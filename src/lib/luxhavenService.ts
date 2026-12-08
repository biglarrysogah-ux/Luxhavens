import { STORAGE_BUCKETS } from './constants';
import { getPublicStorageUrl, getSupabaseClient } from './supabaseClient';
import type {
  MediaType,
  PropertyMediaRecord,
  PropertyRecord,
  PropertyWithMedia,
  SiteAssetRecord,
  SiteAssetsState,
} from '../types/luxhaven';

function sanitizeFilename(filename: string): string {
  const cleaned = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.slice(-100) || `file_${Date.now()}`;
}

async function fetchOwnerJson<T>(
  url: string,
  ownerToken: string,
  init: RequestInit = {}
): Promise<T> {
  if (!ownerToken) {
    throw new Error('Owner authentication required. Please sign in again.');
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ownerToken}`,
      ...(init.headers || {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

async function uploadFileViaSignedUrl(
  ownerToken: string,
  bucket: string,
  filePath: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<void> {
  const { signedUrl } = await fetchOwnerJson<{ signedUrl: string; token: string; path: string }>(
    '/api/owner/storage/signed-upload',
    ownerToken,
    {
      method: 'POST',
      body: JSON.stringify({ bucket, filePath }),
    }
  );

  const formData = new FormData();
  formData.append('cacheControl', '3600');
  formData.append('', file);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl, true);
    xhr.setRequestHeader('x-upsert', 'false');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        let errMessage = `Storage upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
          errMessage = parsed.message || parsed.error || errMessage;
        } catch {
          // ignore parse error
        }
        reject(new Error(errMessage));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error interrupted the upload to Supabase Storage.'));
    };

    xhr.send(formData);
  });
}

export async function fetchSiteAssets(): Promise<{
  assets: SiteAssetsState;
  configured: boolean;
  error?: string;
}> {
  const client = await getSupabaseClient();
  if (!client) {
    return {
      configured: false,
      assets: {
        homepageVideoUrl: null,
        homepageVideoPath: null,
        homepageVideoUpdatedAt: null,
        sellProfileUrl: null,
        sellProfilePath: null,
        sellProfileUpdatedAt: null,
      },
    };
  }

  const { data, error } = await client
    .from('site_assets')
    .select('id, asset_type, file_path, created_at, updated_at');

  if (error) {
    return {
      configured: true,
      error: error.message,
      assets: {
        homepageVideoUrl: null,
        homepageVideoPath: null,
        homepageVideoUpdatedAt: null,
        sellProfileUrl: null,
        sellProfilePath: null,
        sellProfileUpdatedAt: null,
      },
    };
  }

  const rows = (data || []) as SiteAssetRecord[];
  const bg = rows.find((r) => r.asset_type === 'homepage_background_video');
  const profile = rows.find((r) => r.asset_type === 'sell_with_me_profile');

  return {
    configured: true,
    assets: {
      homepageVideoUrl: bg
        ? getPublicStorageUrl(client, STORAGE_BUCKETS.HOMEPAGE_BACKGROUND, bg.file_path)
        : null,
      homepageVideoPath: bg?.file_path ?? null,
      homepageVideoUpdatedAt: bg?.updated_at ?? null,
      sellProfileUrl: profile
        ? getPublicStorageUrl(client, STORAGE_BUCKETS.SELL_WITH_ME_PROFILE, profile.file_path)
        : null,
      sellProfilePath: profile?.file_path ?? null,
      sellProfileUpdatedAt: profile?.updated_at ?? null,
    },
  };
}

export async function fetchPublishedProperties(): Promise<{
  properties: PropertyWithMedia[];
  configured: boolean;
  error?: string;
}> {
  const client = await getSupabaseClient();
  if (!client) {
    return { properties: [], configured: false };
  }

  const { data: propRows, error: propError } = await client
    .from('properties')
    .select('id, price, location, description, published, created_at, updated_at')
    .eq('published', true)
    .order('created_at', { ascending: false });

  if (propError) {
    return { properties: [], configured: true, error: propError.message };
  }

  const properties = (propRows || []) as PropertyRecord[];
  if (properties.length === 0) {
    return { properties: [], configured: true };
  }

  const propertyIds = properties.map((p) => p.id);
  const { data: mediaRows, error: mediaError } = await client
    .from('property_media')
    .select('id, property_id, file_path, media_type, display_order, created_at')
    .in('property_id', propertyIds)
    .order('display_order', { ascending: true });

  if (mediaError) {
    return { properties: [], configured: true, error: mediaError.message };
  }

  const mediaByProperty = new Map<string, Array<PropertyMediaRecord & { public_url: string }>>();
  for (const row of (mediaRows || []) as PropertyMediaRecord[]) {
    const public_url = getPublicStorageUrl(client, STORAGE_BUCKETS.PROPERTY_MEDIA, row.file_path);
    const list = mediaByProperty.get(row.property_id) || [];
    list.push({ ...row, public_url });
    mediaByProperty.set(row.property_id, list);
  }

  const combined: PropertyWithMedia[] = properties.map((prop) => ({
    ...prop,
    media: mediaByProperty.get(prop.id) || [],
  }));

  return { properties: combined, configured: true };
}

export async function uploadHomepageBackgroundVideo(
  ownerToken: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<void> {
  if (!file.type.startsWith('video/')) {
    throw new Error('Please select a valid video file (MP4, MOV, WebM, etc.).');
  }

  const newFilePath = `bg-${Date.now()}-${sanitizeFilename(file.name)}`;
  await uploadFileViaSignedUrl(
    ownerToken,
    STORAGE_BUCKETS.HOMEPAGE_BACKGROUND,
    newFilePath,
    file,
    onProgress
  );

  await fetchOwnerJson('/api/owner/site-asset', ownerToken, {
    method: 'POST',
    body: JSON.stringify({
      assetType: 'homepage_background_video',
      filePath: newFilePath,
    }),
  });
}

export async function deleteHomepageBackgroundVideo(
  ownerToken: string,
  filePath: string
): Promise<void> {
  await fetchOwnerJson('/api/owner/site-asset', ownerToken, {
    method: 'DELETE',
    body: JSON.stringify({
      assetType: 'homepage_background_video',
      filePath,
    }),
  });
}

export async function uploadSellWithMeProfile(
  ownerToken: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<void> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, WebP, etc.).');
  }

  const newFilePath = `owner-portrait-${Date.now()}-${sanitizeFilename(file.name)}`;
  await uploadFileViaSignedUrl(
    ownerToken,
    STORAGE_BUCKETS.SELL_WITH_ME_PROFILE,
    newFilePath,
    file,
    onProgress
  );

  await fetchOwnerJson('/api/owner/site-asset', ownerToken, {
    method: 'POST',
    body: JSON.stringify({
      assetType: 'sell_with_me_profile',
      filePath: newFilePath,
    }),
  });
}

export async function deleteSellWithMeProfile(
  ownerToken: string,
  filePath: string
): Promise<void> {
  await fetchOwnerJson('/api/owner/site-asset', ownerToken, {
    method: 'DELETE',
    body: JSON.stringify({
      assetType: 'sell_with_me_profile',
      filePath,
    }),
  });
}

export interface StagedPropertyMedia {
  id: string;
  file: File;
  mediaType: MediaType;
}

export async function createPropertyListing(
  ownerToken: string,
  input: {
    price: string;
    location: string;
    description: string;
    mediaItems: StagedPropertyMedia[];
  },
  onProgress?: (status: {
    currentFile: number;
    totalFiles: number;
    filePercent: number;
    overallPercent: number;
  }) => void
): Promise<string> {
  const price = input.price.trim();
  const location = input.location.trim();
  const description = input.description.trim();

  if (!price || !location || !description) {
    throw new Error('Property price, location, and description are all required.');
  }

  if (input.mediaItems.length === 0) {
    throw new Error('Please attach at least one image or video for this property listing.');
  }

  const { id: propertyId } = await fetchOwnerJson<{ id: string }>(
    '/api/owner/properties/draft',
    ownerToken,
    {
      method: 'POST',
      body: JSON.stringify({ price, location, description }),
    }
  );

  const uploadedPaths: string[] = [];
  const mediaDescriptors: Array<{ filePath: string; mediaType: MediaType }> = [];

  try {
    const total = input.mediaItems.length;
    for (let i = 0; i < total; i++) {
      const item = input.mediaItems[i];
      const filePath = `${propertyId}/${String(i).padStart(3, '0')}-${Date.now()}-${sanitizeFilename(item.file.name)}`;

      await uploadFileViaSignedUrl(
        ownerToken,
        STORAGE_BUCKETS.PROPERTY_MEDIA,
        filePath,
        item.file,
        (filePct) => {
          const overall = Math.round(((i + filePct / 100) / total) * 100);
          onProgress?.({
            currentFile: i + 1,
            totalFiles: total,
            filePercent: filePct,
            overallPercent: overall,
          });
        }
      );

      uploadedPaths.push(filePath);
      mediaDescriptors.push({
        filePath,
        mediaType: item.mediaType,
      });
    }

    await fetchOwnerJson(`/api/owner/properties/${encodeURIComponent(propertyId)}/publish`, ownerToken, {
      method: 'POST',
      body: JSON.stringify({ mediaItems: mediaDescriptors }),
    });

    return propertyId;
  } catch (err) {
    if (uploadedPaths.length > 0) {
      await fetchOwnerJson('/api/owner/storage/remove', ownerToken, {
        method: 'POST',
        body: JSON.stringify({
          bucket: STORAGE_BUCKETS.PROPERTY_MEDIA,
          paths: uploadedPaths,
        }),
      }).catch(() => {});
    }
    await fetchOwnerJson(`/api/owner/properties/${encodeURIComponent(propertyId)}`, ownerToken, {
      method: 'DELETE',
    }).catch(() => {});
    throw err;
  }
}

export async function deletePropertyListing(
  ownerToken: string,
  property: PropertyWithMedia
): Promise<void> {
  await fetchOwnerJson(`/api/owner/properties/${encodeURIComponent(property.id)}`, ownerToken, {
    method: 'DELETE',
  });
}
