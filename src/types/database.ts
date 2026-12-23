export type AccountType = 'individual' | 'organization';

export type OrgType =
  | 'ngo_charity'
  | 'local_initiative'
  | 'school_institution'
  | 'religious_community'
  | 'other';

export type BihRegion =
  | 'una_sana'
  | 'posavina'
  | 'tuzla'
  | 'zenica_doboj'
  | 'bosnian_podrinje'
  | 'central_bosnia'
  | 'herzegovina_neretva'
  | 'west_herzegovina'
  | 'sarajevo'
  | 'canton_10'
  | 'republika_srpska'
  | 'brcko_district';

export type ListingType = 'need' | 'offer';

export type ListingKind = 'goods' | 'service';

export type GoodsCategory =
  | 'clothing_footwear'
  | 'furniture_home'
  | 'electronics_appliances'
  | 'food_hygiene'
  | 'baby_kids'
  | 'school_books'
  | 'medical_mobility'
  | 'sports_hobby'
  | 'other_goods';

export type ServiceCategory =
  | 'tutoring_education'
  | 'repairs_maintenance'
  | 'transport_moving'
  | 'legal_admin'
  | 'it_tech_support'
  | 'healthcare_caregiving'
  | 'translation_writing'
  | 'volunteering_general'
  | 'other_services';

export type ListingCategory = GoodsCategory | ServiceCategory;

export type GoodsCondition =
  | 'new'
  | 'like_new'
  | 'used'
  | 'needs_minor_repair';

export type ListingStatus = 'active' | 'reserved' | 'fulfilled' | 'expired';

export type Profile = {
  id: string;
  account_type: AccountType;
  display_name: string;
  avatar_url: string | null;
  default_region: BihRegion | null;
  default_city: string | null;
  bio: string | null;
  org_type: OrgType | null;
  website_url: string | null;
  registration_number: string | null;
  address: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
};

export type ProfileInsert = {
  id: string;
  account_type?: AccountType;
  display_name: string;
  avatar_url?: string | null;
  default_region?: BihRegion | null;
  default_city?: string | null;
  bio?: string | null;
  org_type?: OrgType | null;
  website_url?: string | null;
  registration_number?: string | null;
  address?: string | null;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type ProfileUpdate = {
  id?: string;
  account_type?: AccountType;
  display_name?: string;
  avatar_url?: string | null;
  default_region?: BihRegion | null;
  default_city?: string | null;
  bio?: string | null;
  org_type?: OrgType | null;
  website_url?: string | null;
  registration_number?: string | null;
  address?: string | null;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type ProfileContacts = {
  profile_id: string;
  phone: string | null;
  whatsapp: string | null;
  viber: string | null;
  contact_email: string | null;
  created_at: string;
  updated_at: string;
};

export type ProfileContactsInsert = {
  profile_id: string;
  phone?: string | null;
  whatsapp?: string | null;
  viber?: string | null;
  contact_email?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ProfileContactsUpdate = {
  profile_id?: string;
  phone?: string | null;
  whatsapp?: string | null;
  viber?: string | null;
  contact_email?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type Listing = {
  id: string;
  user_id: string;
  type: ListingType;
  kind: ListingKind;
  title: string;
  description: string | null;
  category: ListingCategory;
  condition: GoodsCondition | null;
  is_remote: boolean;
  region: BihRegion | null;
  city: string | null;
  image_urls: string[];
  share_phone: boolean;
  share_whatsapp: boolean;
  share_viber: boolean;
  share_email: boolean;
  status: ListingStatus;
  expires_at: string;
  created_at: string;
  updated_at: string;
};

export type ListingInsert = {
  id?: string;
  user_id: string;
  type: ListingType;
  kind: ListingKind;
  title: string;
  description?: string | null;
  category: ListingCategory;
  condition?: GoodsCondition | null;
  is_remote?: boolean;
  region?: BihRegion | null;
  city?: string | null;
  image_urls?: string[];
  share_phone?: boolean;
  share_whatsapp?: boolean;
  share_viber?: boolean;
  share_email?: boolean;
  status?: ListingStatus;
  expires_at?: string;
  created_at?: string;
  updated_at?: string;
};

export type ListingUpdate = {
  id?: string;
  user_id?: string;
  type?: ListingType;
  kind?: ListingKind;
  title?: string;
  description?: string | null;
  category?: ListingCategory;
  condition?: GoodsCondition | null;
  is_remote?: boolean;
  region?: BihRegion | null;
  city?: string | null;
  image_urls?: string[];
  share_phone?: boolean;
  share_whatsapp?: boolean;
  share_viber?: boolean;
  share_email?: boolean;
  status?: ListingStatus;
  expires_at?: string;
  created_at?: string;
  updated_at?: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      profile_contacts: {
        Row: ProfileContacts;
        Insert: ProfileContactsInsert;
        Update: ProfileContactsUpdate;
        Relationships: [
          {
            foreignKeyName: 'profile_contacts_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      listings: {
        Row: Listing;
        Insert: ListingInsert;
        Update: ListingUpdate;
        Relationships: [
          {
            foreignKeyName: 'listings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      renew_listing: {
        Args: {
          target_listing_id: string;
        };
        Returns: Listing;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
