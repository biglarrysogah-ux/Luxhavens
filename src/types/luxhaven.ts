export type PageRoute = 'home' | 'properties' | 'sell' | 'tour' | 'owner';

export type MediaType = 'image' | 'video';

export type SiteAssetType = 'homepage_background_video' | 'sell_with_me_profile';

export interface PropertyRecord {
  id: string;
  price: string;
  location: string;
  description: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface PropertyMediaRecord {
  id: string;
  property_id: string;
  file_path: string;
  media_type: MediaType;
  display_order: number;
  created_at: string;
  public_url?: string;
}

export interface PropertyWithMedia extends PropertyRecord {
  media: Array<PropertyMediaRecord & { public_url: string }>;
}

export interface SiteAssetRecord {
  id: string;
  asset_type: SiteAssetType;
  file_path: string;
  created_at: string;
  updated_at: string;
}

export interface SiteAssetsState {
  homepageVideoUrl: string | null;
  homepageVideoPath: string | null;
  homepageVideoUpdatedAt: string | null;
  sellProfileUrl: string | null;
  sellProfilePath: string | null;
  sellProfileUpdatedAt: string | null;
}

export interface SupabaseConfigInfo {
  configured: boolean;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export interface SupabaseHealthStatus {
  configured: boolean;
  connected: boolean;
  ready?: boolean;
  tables: Record<string, boolean>;
  buckets: Record<string, boolean>;
  message?: string;
}
