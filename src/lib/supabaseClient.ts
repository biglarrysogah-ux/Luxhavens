import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfigInfo, SupabaseHealthStatus } from '../types/luxhaven';

let cachedClient: SupabaseClient | null = null;
let cachedConfig: SupabaseConfigInfo | null = null;
let configPromise: Promise<SupabaseConfigInfo> | null = null;

export async function getSupabasePublicConfig(): Promise<SupabaseConfigInfo> {
  if (cachedConfig) return cachedConfig;

  const viteUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const viteAnon = (
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (viteUrl && viteAnon) {
    cachedConfig = {
      configured: true,
      supabaseUrl: viteUrl,
      supabaseAnonKey: viteAnon,
    };
    return cachedConfig;
  }

  if (!configPromise) {
    configPromise = fetch('/api/config')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Failed to load backend configuration.');
        }
        const data = (await res.json()) as SupabaseConfigInfo;
        cachedConfig = data;
        return data;
      })
      .catch(() => ({
        configured: false,
        supabaseUrl: null,
        supabaseAnonKey: null,
      }))
      .finally(() => {
        configPromise = null;
      });
  }

  return configPromise;
}

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (cachedClient) return cachedClient;

  const config = await getSupabasePublicConfig();
  if (!config.configured || !config.supabaseUrl || !config.supabaseAnonKey) {
    return null;
  }

  cachedClient = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  return cachedClient;
}

export async function fetchSupabaseHealth(): Promise<SupabaseHealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Unable to inspect Supabase backend health.');
  }
  return (await res.json()) as SupabaseHealthStatus;
}

export function getPublicStorageUrl(
  client: SupabaseClient,
  bucket: string,
  filePath: string
): string {
  const { data } = client.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}
