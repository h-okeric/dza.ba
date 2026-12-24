import {
  Baby,
  BookOpen,
  Dumbbell,
  GraduationCap,
  HandHelping,
  HeartPulse,
  Languages,
  Laptop,
  MonitorCog,
  Package,
  Scale,
  Shirt,
  ShoppingBasket,
  Sofa,
  Sparkles,
  Stethoscope,
  Truck,
  Wrench,
} from 'lucide-react';
import type { ListingCategory } from '@/types/database';

interface ListingCategoryIconProps {
  category: ListingCategory;
  className?: string;
}

export function ListingCategoryIcon({
  category,
  className,
}: ListingCategoryIconProps) {
  switch (category) {
    case 'clothing_footwear':
      return <Shirt className={className} aria-hidden="true" />;
    case 'furniture_home':
      return <Sofa className={className} aria-hidden="true" />;
    case 'electronics_appliances':
      return <Laptop className={className} aria-hidden="true" />;
    case 'food_hygiene':
      return <ShoppingBasket className={className} aria-hidden="true" />;
    case 'baby_kids':
      return <Baby className={className} aria-hidden="true" />;
    case 'school_books':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'medical_mobility':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'sports_hobby':
      return <Dumbbell className={className} aria-hidden="true" />;
    case 'other_goods':
      return <Package className={className} aria-hidden="true" />;
    case 'tutoring_education':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'repairs_maintenance':
      return <Wrench className={className} aria-hidden="true" />;
    case 'transport_moving':
      return <Truck className={className} aria-hidden="true" />;
    case 'legal_admin':
      return <Scale className={className} aria-hidden="true" />;
    case 'it_tech_support':
      return <MonitorCog className={className} aria-hidden="true" />;
    case 'healthcare_caregiving':
      return <Stethoscope className={className} aria-hidden="true" />;
    case 'translation_writing':
      return <Languages className={className} aria-hidden="true" />;
    case 'volunteering_general':
      return <HandHelping className={className} aria-hidden="true" />;
    case 'other_services':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
