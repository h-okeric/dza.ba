import * as React from 'react';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Star,
  UploadCloud,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  translateMessage,
  type TranslatableMessage,
} from '@/lib/i18n-message';
import {
  ACCEPTED_IMAGE_MIME_TYPES,
  compressImageFile,
  formatFileSize,
  ImageCompressionError,
  LISTING_IMAGE_COMPRESSION_OPTIONS,
} from '@/lib/image-compression';
import { cn } from '@/lib/utils';

export interface ExistingImageItem {
  id: string;
  kind: 'existing';
  url: string;
  previewUrl: string;
}

export interface UploadedImageItem {
  id: string;
  kind?: 'new';
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
  mimeType: 'image/webp' | 'image/jpeg';
}

export type ListingPhotoItem = ExistingImageItem | UploadedImageItem;

interface ListingImageUploaderProps<T extends ListingPhotoItem = UploadedImageItem> {
  images: T[];
  onChange: React.Dispatch<React.SetStateAction<T[]>>;
  maxImages?: number;
  disabled?: boolean;
  onCompressingChange?: (compressing: boolean) => void;
}

const ACCEPT_ATTRIBUTE = ACCEPTED_IMAGE_MIME_TYPES.join(',');

export function ListingImageUploader<T extends ListingPhotoItem = UploadedImageItem>({
  images,
  onChange,
  maxImages = 4,
  disabled = false,
  onCompressingChange,
}: ListingImageUploaderProps<T>) {
  const { t } = useTranslation('listings');
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const ownedUrlsRef = React.useRef<Set<string>>(new Set());
  const isMountedRef = React.useRef(true);
  const onCompressingChangeRef = React.useRef(onCompressingChange);

  React.useEffect(() => {
    onCompressingChangeRef.current = onCompressingChange;
  }, [onCompressingChange]);

  const [isDragging, setIsDragging] = React.useState(false);
  const [compressing, setCompressing] = React.useState(false);
  const [errors, setErrors] = React.useState<TranslatableMessage[]>([]);

  // Track mount status and revoke any object URLs still owned by this component on unmount
  React.useEffect(() => {
    isMountedRef.current = true;
    const ownedUrls = ownedUrlsRef.current;
    return () => {
      isMountedRef.current = false;
      onCompressingChangeRef.current?.(false);
      ownedUrls.forEach((url) => URL.revokeObjectURL(url));
      ownedUrls.clear();
    };
  }, []);

  const remainingSlots = Math.max(0, maxImages - images.length);
  const isInteractive = !disabled && !compressing && remainingSlots > 0;

  const processFiles = React.useCallback(
    async (fileList: FileList | File[]) => {
      if (disabled) {
        return;
      }

      const incoming = Array.from(fileList);
      if (incoming.length === 0) {
        return;
      }

      const nextErrors: TranslatableMessage[] = [];
      if (remainingSlots <= 0) {
        setErrors([{ key: 'photos.errors.maxExceeded', params: { max: maxImages } }]);
        return;
      }

      const filesToProcess = incoming.slice(0, remainingSlots);
      if (incoming.length > remainingSlots) {
        nextErrors.push({ key: 'photos.errors.maxExceeded', params: { max: maxImages } });
      }

      setCompressing(true);
      onCompressingChangeRef.current?.(true);
      setErrors([]);

      const newlyCompressed: UploadedImageItem[] = [];

      try {
        for (const file of filesToProcess) {
          try {
            const result = await compressImageFile(file, LISTING_IMAGE_COMPRESSION_OPTIONS);
            if (!isMountedRef.current) {
              return;
            }
            const previewUrl = URL.createObjectURL(result.blob);
            ownedUrlsRef.current.add(previewUrl);

            newlyCompressed.push({
              id: crypto.randomUUID(),
              kind: 'new',
              file: result.file,
              previewUrl,
              width: result.width,
              height: result.height,
              originalSize: result.originalSize,
              compressedSize: result.compressedSize,
              mimeType: result.mimeType,
            });
          } catch (error) {
            if (!isMountedRef.current) {
              return;
            }
            if (error instanceof ImageCompressionError) {
              nextErrors.push({ key: `photos.errors.${error.code}` });
            } else {
              nextErrors.push({ key: 'photos.errors.encode_failed' });
            }
          }
        }

        if (!isMountedRef.current) {
          return;
        }

        if (newlyCompressed.length > 0) {
          onChange((prev) =>
            [...prev, ...(newlyCompressed as unknown as T[])].slice(0, maxImages),
          );
        }
        // Deduplicate identical error keys when user drops multiple invalid files
        const seen = new Set<string>();
        const uniqueErrors = nextErrors.filter((item) => {
          if (seen.has(item.key)) {
            return false;
          }
          seen.add(item.key);
          return true;
        });
        setErrors(uniqueErrors);
      } finally {
        if (isMountedRef.current) {
          setCompressing(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }
        onCompressingChangeRef.current?.(false);
      }
    },
    [disabled, maxImages, onChange, remainingSlots],
  );

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void processFiles(event.target.files);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isInteractive) {
      return;
    }
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    // Only reset drag state when leaving the dropzone container itself
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!isInteractive) {
      return;
    }
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void processFiles(event.dataTransfer.files);
    }
  };

  const handleRemove = (targetId: string) => {
    if (disabled) {
      return;
    }
    const target = images.find((item) => item.id === targetId);
    if (target && ownedUrlsRef.current.has(target.previewUrl)) {
      URL.revokeObjectURL(target.previewUrl);
      ownedUrlsRef.current.delete(target.previewUrl);
    }
    onChange((prev) => prev.filter((item) => item.id !== targetId));
  };

  const handleSetAsCover = (targetId: string) => {
    if (disabled) {
      return;
    }
    onChange((prev) => {
      const targetIndex = prev.findIndex((item) => item.id === targetId);
      if (targetIndex <= 0) {
        return prev;
      }
      const next = [...prev];
      const [selected] = next.splice(targetIndex, 1);
      next.unshift(selected);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        multiple
        disabled={!isInteractive}
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label={t('photos.chooseButton')}
      />

      {/* Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors',
          isDragging
            ? 'border-primary bg-accent/50'
            : 'border-border bg-muted/30 hover:bg-muted/50',
          !isInteractive && 'opacity-65',
        )}
      >
        <div className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
          {compressing ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="size-5" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-1">
          {compressing ? (
            <p
              role="status"
              aria-live="polite"
              className="text-sm font-medium text-foreground"
            >
              {t('photos.compressing')}
            </p>
          ) : (
            <p className="text-sm font-medium text-foreground">
              {t('photos.dropzoneTitle')}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {t('photos.dropzoneSubtitle', { max: maxImages })}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={!isInteractive}
            className="min-h-11"
          >
            <ImagePlus aria-hidden="true" />
            <span>{t('photos.chooseButton')}</span>
          </Button>
          <span
            className="text-xs font-medium text-muted-foreground"
            aria-live="polite"
          >
            {t('photos.countLabel', { count: images.length, max: maxImages })}
          </span>
        </div>
      </div>

      {/* Validation / compression errors */}
      {errors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>
            <ul className="list-disc space-y-1 pl-4">
              {errors.map((err) => (
                <li key={err.key}>{translateMessage(t, err)}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Preview grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((item, index) => {
            const isCover = index === 0;
            return (
              <div
                key={item.id}
                className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  <img
                    src={item.previewUrl}
                    alt={t('photos.previewAlt', { index: index + 1 })}
                    className="size-full object-cover"
                  />

                  {isCover && (
                    <Badge
                      variant="default"
                      className="absolute top-2 left-2 px-2 py-0.5 text-[11px] shadow-xs"
                    >
                      <Star className="size-3 fill-current" aria-hidden="true" />
                      <span>{t('photos.coverBadge')}</span>
                    </Badge>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    disabled={disabled}
                    aria-label={t('photos.removePhoto', { index: index + 1 })}
                    className={cn(
                      'absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-full bg-background/90 text-foreground shadow-xs backdrop-blur-xs transition-colors sm:size-8',
                      'hover:bg-destructive hover:text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      disabled && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5 p-2">
                  <p className="truncate text-[11px] font-medium text-muted-foreground">
                    {item.kind === 'existing'
                      ? t('photos.savedPhoto')
                      : t('photos.sizeSavings', {
                          original: formatFileSize(item.originalSize),
                          compressed: formatFileSize(item.compressedSize),
                        })}
                  </p>

                  {!isCover && (
                    <button
                      type="button"
                      onClick={() => handleSetAsCover(item.id)}
                      disabled={disabled}
                      className={cn(
                        'inline-flex min-h-11 items-center justify-center gap-1 rounded-md border border-border bg-secondary/50 px-2 py-1 text-[11px] font-medium text-secondary-foreground transition-colors sm:min-h-8',
                        'hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        disabled && 'cursor-not-allowed opacity-50',
                      )}
                    >
                      <Star className="size-3" aria-hidden="true" />
                      <span>{t('photos.setAsCover')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
