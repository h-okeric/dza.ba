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

export type GoodsCondition = 'new' | 'used';

export type ListingCondition = GoodsCondition;

export type ListingStatus = 'active' | 'reserved' | 'fulfilled' | 'expired';

export type ListingReportReason =
  | 'asking_for_money'
  | 'spam_scam'
  | 'inappropriate'
  | 'already_fulfilled'
  | 'other';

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
  quantity: number | null;
  is_unlimited: boolean;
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
  quantity?: number | null;
  is_unlimited?: boolean;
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
  quantity?: number | null;
  is_unlimited?: boolean;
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

export type Conversation = {
  id: string;
  listing_id: string;
  poster_id: string;
  inquirer_id: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
};

export type ConversationRow = Conversation;

export type ConversationInsert = {
  id?: string;
  listing_id: string;
  poster_id: string;
  inquirer_id: string;
  last_message_at?: string;
  created_at?: string;
  updated_at?: string;
};

export type ConversationUpdate = {
  id?: string;
  listing_id?: string;
  poster_id?: string;
  inquirer_id?: string;
  last_message_at?: string;
  created_at?: string;
  updated_at?: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type MessageRow = Message;

export type MessageInsert = {
  id?: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at?: string | null;
  created_at?: string;
};

export type MessageUpdate = {
  id?: string;
  conversation_id?: string;
  sender_id?: string;
  body?: string;
  read_at?: string | null;
  created_at?: string;
};

export type SavedListing = {
  user_id: string;
  listing_id: string;
  created_at: string;
};

export type SavedListingRow = SavedListing;

export type SavedListingInsert = {
  user_id: string;
  listing_id: string;
  created_at?: string;
};

export type SavedListingUpdate = {
  user_id?: string;
  listing_id?: string;
  created_at?: string;
};

export type ListingReport = {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: ListingReportReason;
  details: string | null;
  created_at: string;
};

export type ListingReportRow = ListingReport;

export type ListingReportInsert = {
  id?: string;
  listing_id: string;
  reporter_id: string;
  reason: ListingReportReason;
  details?: string | null;
  created_at?: string;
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
      conversations: {
        Row: Conversation;
        Insert: ConversationInsert;
        Update: ConversationUpdate;
        Relationships: [
          {
            foreignKeyName: 'conversations_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_poster_id_fkey';
            columns: ['poster_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_inquirer_id_fkey';
            columns: ['inquirer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: Message;
        Insert: MessageInsert;
        Update: MessageUpdate;
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_listings: {
        Row: SavedListing;
        Insert: SavedListingInsert;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'saved_listings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'saved_listings_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
        ];
      };
      listing_reports: {
        Row: ListingReport;
        Insert: ListingReportInsert;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'listing_reports_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'listing_reports_reporter_id_fkey';
            columns: ['reporter_id'];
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
      mark_conversation_read: {
        Args: {
          p_conversation_id: string;
        };
        Returns: number;
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
