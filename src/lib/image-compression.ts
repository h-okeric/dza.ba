export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AcceptedImageMimeType = (typeof ACCEPTED_IMAGE_MIME_TYPES)[number];

export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw safety cap

export type ImageCompressionErrorCode =
  | 'invalid_type'
  | 'file_too_large'
  | 'decode_failed'
  | 'encode_failed'
  | 'still_too_large';

export class ImageCompressionError extends Error {
  readonly code: ImageCompressionErrorCode;

  constructor(code: ImageCompressionErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'ImageCompressionError';
    this.code = code;
  }
}

export interface ImageCompressionOptions {
  /** Maximum width or height in pixels (proportional resize, never upscaled). */
  maxDimension?: number;
  /** Target output size in bytes; quality steps down to approach this target. */
  targetBytes?: number;
  /** Hard upper bound in bytes (must stay below Supabase bucket limit). */
  maxBytes?: number;
  /** Maximum accepted raw input file size in bytes. */
  maxRawBytes?: number;
  /** Starting encoder quality in (0, 1]. */
  initialQuality?: number;
  /** Minimum encoder quality floor in (0, 1]. */
  minQuality?: number;
  /** Quality decrement per pass. */
  qualityStep?: number;
}

export const LISTING_IMAGE_COMPRESSION_OPTIONS: Required<ImageCompressionOptions> = {
  maxDimension: 1280,
  targetBytes: 240 * 1024, // ~240 KB sweet spot
  maxBytes: 950 * 1024, // safely under 1 MiB Supabase listing-images limit
  maxRawBytes: MAX_RAW_IMAGE_BYTES,
  initialQuality: 0.82,
  minQuality: 0.45,
  qualityStep: 0.08,
};

export const AVATAR_IMAGE_COMPRESSION_OPTIONS: Required<ImageCompressionOptions> = {
  maxDimension: 512,
  targetBytes: 150 * 1024,
  maxBytes: 480 * 1024, // safely under 512 KiB Supabase avatars limit
  maxRawBytes: MAX_RAW_IMAGE_BYTES,
  initialQuality: 0.82,
  minQuality: 0.45,
  qualityStep: 0.08,
};

export interface CompressedImageResult {
  file: File;
  blob: Blob;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
  mimeType: 'image/webp' | 'image/jpeg';
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

export function isAcceptedImageMimeType(mimeType: string): mimeType is AcceptedImageMimeType {
  return (ACCEPTED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  // Prefer createImageBitmap where supported (handles EXIF orientation natively)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement fallback
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new ImageCompressionError('decode_failed'));
      image.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) {
      URL.revokeObjectURL(objectUrl);
      throw new ImageCompressionError('decode_failed');
    }

    return {
      source: img,
      width,
      height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    if (error instanceof ImageCompressionError) {
      throw error;
    }
    throw new ImageCompressionError('decode_failed');
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function renderToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  fillWhiteBackground: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new ImageCompressionError('encode_failed');
  }

  if (fillWhiteBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

async function encodeWithQualityLoop(
  source: CanvasImageSource,
  width: number,
  height: number,
  config: Required<ImageCompressionOptions>,
): Promise<{ blob: Blob; mimeType: 'image/webp' | 'image/jpeg' }> {
  // Try WebP first
  let canvas = renderToCanvas(source, width, height, false);
  let targetMime: 'image/webp' | 'image/jpeg' = 'image/webp';
  let quality = config.initialQuality;

  let blob = await canvasToBlob(canvas, 'image/webp', quality);

  // Some browsers silently fall back to image/png when image/webp is unsupported
  if (!blob || blob.type !== 'image/webp') {
    targetMime = 'image/jpeg';
    canvas = renderToCanvas(source, width, height, true);
    blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  }

  if (!blob) {
    throw new ImageCompressionError('encode_failed');
  }

  while (blob.size > config.targetBytes && quality > config.minQuality + 1e-6) {
    quality = Math.max(config.minQuality, Number((quality - config.qualityStep).toFixed(2)));
    const nextBlob = await canvasToBlob(canvas, targetMime, quality);
    if (!nextBlob) {
      break;
    }
    blob = nextBlob;
  }

  return { blob, mimeType: targetMime };
}

function replaceFileExtension(fileName: string, extension: 'webp' | 'jpg'): string {
  const baseName = fileName.replace(/\.[^/.]+$/, '').trim() || 'image';
  return `${baseName}.${extension}`;
}

export async function compressImageFile(
  file: File,
  options?: ImageCompressionOptions,
): Promise<CompressedImageResult> {
  const config: Required<ImageCompressionOptions> = {
    ...LISTING_IMAGE_COMPRESSION_OPTIONS,
    ...options,
  };

  if (!isAcceptedImageMimeType(file.type)) {
    throw new ImageCompressionError('invalid_type');
  }

  if (file.size > config.maxRawBytes) {
    throw new ImageCompressionError('file_too_large');
  }

  const decoded = await decodeImageFile(file);

  try {
    const longestEdge = Math.max(decoded.width, decoded.height);
    const scale = longestEdge > config.maxDimension ? config.maxDimension / longestEdge : 1;

    let targetWidth = Math.max(1, Math.round(decoded.width * scale));
    let targetHeight = Math.max(1, Math.round(decoded.height * scale));

    let encoded = await encodeWithQualityLoop(decoded.source, targetWidth, targetHeight, config);

    // Safety pass: if still above hard bucket cap, step dimensions down once or twice
    let resizeAttempts = 0;
    while (encoded.blob.size > config.maxBytes && resizeAttempts < 2) {
      resizeAttempts += 1;
      targetWidth = Math.max(1, Math.round(targetWidth * 0.78));
      targetHeight = Math.max(1, Math.round(targetHeight * 0.78));
      encoded = await encodeWithQualityLoop(decoded.source, targetWidth, targetHeight, config);
    }

    if (encoded.blob.size > config.maxBytes) {
      throw new ImageCompressionError('still_too_large');
    }

    const extension = encoded.mimeType === 'image/webp' ? 'webp' : 'jpg';
    const compressedFile = new File(
      [encoded.blob],
      replaceFileExtension(file.name, extension),
      {
        type: encoded.mimeType,
        lastModified: Date.now(),
      },
    );

    return {
      file: compressedFile,
      blob: encoded.blob,
      width: targetWidth,
      height: targetHeight,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      mimeType: encoded.mimeType,
    };
  } finally {
    decoded.cleanup();
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)} KB`;
  }
  return `${(kb / 1024).toFixed(1)} MB`;
}
