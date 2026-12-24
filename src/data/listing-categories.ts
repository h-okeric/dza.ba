import type {
  GoodsCategory,
  GoodsCondition,
  ListingCategory,
  ListingKind,
  ListingType,
  ServiceCategory,
} from '@/types/database';

export const LISTING_TYPES: readonly ListingType[] = ['offer', 'need'] as const;

export const LISTING_KINDS: readonly ListingKind[] = ['goods', 'service'] as const;

export const GOODS_CATEGORIES: readonly GoodsCategory[] = [
  'clothing_footwear',
  'furniture_home',
  'electronics_appliances',
  'food_hygiene',
  'baby_kids',
  'school_books',
  'medical_mobility',
  'sports_hobby',
  'other_goods',
] as const;

export const SERVICE_CATEGORIES: readonly ServiceCategory[] = [
  'tutoring_education',
  'repairs_maintenance',
  'transport_moving',
  'legal_admin',
  'it_tech_support',
  'healthcare_caregiving',
  'translation_writing',
  'volunteering_general',
  'other_services',
] as const;

export const GOODS_CONDITIONS: readonly GoodsCondition[] = [
  'new',
  'like_new',
  'used',
  'needs_minor_repair',
] as const;

export function getCategoriesByKind(kind: ListingKind): readonly ListingCategory[] {
  return kind === 'goods' ? GOODS_CATEGORIES : SERVICE_CATEGORIES;
}

export function isCategoryForKind(
  kind: ListingKind,
  value: string,
): value is ListingCategory {
  const list: readonly string[] =
    kind === 'goods' ? GOODS_CATEGORIES : SERVICE_CATEGORIES;
  return list.includes(value);
}

export function isValidGoodsCondition(value: string): value is GoodsCondition {
  return (GOODS_CONDITIONS as readonly string[]).includes(value);
}

export function isValidListingType(value: string): value is ListingType {
  return (LISTING_TYPES as readonly string[]).includes(value);
}

export function isValidListingKind(value: string): value is ListingKind {
  return (LISTING_KINDS as readonly string[]).includes(value);
}
