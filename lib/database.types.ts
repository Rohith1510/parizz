// Maintained against supabase/migrations, including 202612030001_gift_media.sql.
export type Gift = {
  id: string;
  author_id: string;
  submission_key: string;
  contribution_type: 'gifted' | 'found' | 'made';
  title: string;
  description: string;
  original_language: 'en' | 'hi' | 'ta';
  price_paise: number | null;
  price_context: 'paid' | 'seen' | 'maker';
  price_recorded_at: string;
  source_name: string;
  source_url: string | null;
  photo_path: string;
  additional_photo_paths: string[];
  video_path: string | null;
  recipient: string | null;
  occasion: string | null;
  interests: string[];
  reaction: string | null;
  commercial_disclosure: string | null;
  moderation_status: 'published' | 'draft' | 'hidden';
  curated_rank: number;
  content_version: number;
  created_at: string;
  updated_at: string;
};
export type Profile = {
  id: string;
  display_name: string;
  name_pending: boolean;
  avatar_path: string | null;
  created_at: string;
};
export type GiftWithAuthor = Gift & {
  profiles: Pick<Profile, 'display_name'> | null;
  saved?: boolean;
  preview?: boolean;
};
export type GiftCardData = Pick<
  GiftWithAuthor,
  | 'id'
  | 'title'
  | 'source_name'
  | 'source_url'
  | 'photo_path'
  | 'additional_photo_paths'
  | 'video_path'
  | 'price_paise'
  | 'price_context'
  | 'contribution_type'
  | 'commercial_disclosure'
  | 'interests'
  | 'recipient'
  | 'created_at'
  | 'curated_rank'
  | 'profiles'
  | 'saved'
  | 'preview'
>;
type Table<Row, Generated extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Omit<Row, Generated>>;
  Update: Partial<Omit<Row, Generated>>;
  Relationships: [];
};
export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile>;
      gifts: Table<Gift & { search_document: string }, 'search_document'>;
      saved_gifts: Table<{ user_id: string; gift_id: string; created_at: string }>;
      reports: Table<{
        id: string;
        gift_id: string;
        reporter_id: string;
        reason: string;
        created_at: string;
        resolved_at: string | null;
      }>;
      admin_members: Table<{ user_id: string }>;
      photo_uploads: Table<{ path: string; user_id: string; bucket: string; created_at: string }>;
      photo_deletions: Table<{
        path: string;
        bucket: string;
        not_before: string;
        created_at: string;
      }>;
      admin_audit: Table<{
        id: string;
        actor_id: string | null;
        action: string;
        target_id: string | null;
        created_at: string;
      }>;
      rate_limits: Table<{ key: string; count: number; expires_at: string }>;
    };
    Views: Record<string, never>;
    Functions: {
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_seconds: number };
        Returns: boolean;
      };
      moderate_gift: {
        Args: { p_gift: string; p_status: 'published' | 'draft' | 'hidden' };
        Returns: undefined;
      };
      queue_abandoned_photos: { Args: Record<string, never>; Returns: number };
      resolve_report: { Args: { p_report: string }; Returns: undefined };
    };
    Enums: {
      contribution_type: Gift['contribution_type'];
      moderation_status: Gift['moderation_status'];
      price_context: Gift['price_context'];
    };
    CompositeTypes: Record<string, never>;
  };
};
