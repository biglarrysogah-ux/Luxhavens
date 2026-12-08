import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

// Derive a consistent server-side signing key across serverless invocations when
// OWNER_SESSION_SECRET is unset but server secrets exist; otherwise use an ephemeral key.
function resolveSessionSigningSecret(): string {
  const explicit = (process.env.OWNER_SESSION_SECRET || '').trim();
  if (explicit) return explicit;

  const secretSeed = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.OWNER_PASSCODE ||
    ''
  ).trim();
  if (secretSeed) {
    return crypto
      .createHmac('sha256', secretSeed)
      .update('luxhaven-owner-session-key')
      .digest('hex');
  }

  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SIGNING_SECRET = resolveSessionSigningSecret();

// In-memory fallback claimed passcode hash when OWNER_PASSCODE env var is unset
let claimedPasscodeSalt: string | null = null;
let claimedPasscodeHash: string | null = null;

const ALLOWED_BUCKETS = new Set([
  'homepage-background',
  'property-media',
  'sell-with-me-profile',
]);

function getPublicSupabaseEnv() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  return { supabaseUrl, supabaseAnonKey };
}

function getServiceRoleKey() {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

function getAdminSupabaseClient() {
  const { supabaseUrl } = getPublicSupabaseEnv();
  const serviceKey = getServiceRoleKey();
  if (!supabaseUrl || !serviceKey) {
    return null;
  }
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getConfiguredEnvPasscode(): string {
  return (process.env.OWNER_PASSCODE || '').trim();
}

function verifyPasswordAgainstEnv(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyPasswordAgainstClaim(candidate: string): boolean {
  if (!claimedPasscodeSalt || !claimedPasscodeHash) return false;
  const derived = crypto.scryptSync(candidate, claimedPasscodeSalt, 64);
  const expected = Buffer.from(claimedPasscodeHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createOwnerBearerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'luxhaven_owner',
      exp: Date.now() + 12 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(12).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnerBearerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    if (parsed.role !== 'luxhaven_owner') return false;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

function requireOwnerToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyOwnerBearerToken(token)) {
    res.status(401).json({ error: 'Invalid or expired owner session.' });
    return;
  }
  next();
}

function isSafeStoragePath(filePath: unknown): filePath is string {
  if (typeof filePath !== 'string' || !filePath.trim()) return false;
  if (filePath.includes('..') || filePath.startsWith('/')) return false;
  return true;
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/config', (_req: Request, res: Response) => {
    const { supabaseUrl, supabaseAnonKey } = getPublicSupabaseEnv();
    const configured = Boolean(supabaseUrl && supabaseAnonKey);
    res.json({
      configured,
      supabaseUrl: configured ? supabaseUrl : null,
      supabaseAnonKey: configured ? supabaseAnonKey : null,
    });
  });

  app.get('/api/schema', (_req: Request, res: Response) => {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      res.status(404).json({ error: 'Schema SQL file is maintained in supabase/schema.sql.' });
      return;
    }
    const sql = fs.readFileSync(schemaPath, 'utf-8');
    res.json({ sql });
  });

  app.get('/api/health', async (_req: Request, res: Response) => {
    const { supabaseUrl, supabaseAnonKey } = getPublicSupabaseEnv();
    if (!supabaseUrl || !supabaseAnonKey) {
      res.json({
        configured: false,
        connected: false,
        tables: {
          properties: false,
          property_media: false,
          site_assets: false,
          authorized_owners: false,
        },
        buckets: {
          'homepage-background': false,
          'property-media': false,
          'sell-with-me-profile': false,
        },
        message: 'SUPABASE_URL and SUPABASE_ANON_KEY are not configured in environment variables.',
      });
      return;
    }

    const serviceKey = getServiceRoleKey();
    const client = createClient(supabaseUrl, serviceKey || supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tables: Record<string, boolean> = {
      properties: false,
      property_media: false,
      site_assets: false,
      authorized_owners: false,
    };

    for (const table of Object.keys(tables)) {
      try {
        if (table === 'authorized_owners') {
          const authCheck = await client
            .from(table)
            .select('user_id', { count: 'exact', head: true })
            .limit(1);
          tables[table] = !authCheck.error || authCheck.error.code !== '42P01';
        } else {
          const { error } = await client
            .from(table)
            .select('id', { count: 'exact', head: true })
            .limit(1);
          tables[table] = !error || error.code !== '42P01';
        }
      } catch {
        tables[table] = false;
      }
    }

    const buckets: Record<string, boolean> = {
      'homepage-background': false,
      'property-media': false,
      'sell-with-me-profile': false,
    };

    if (serviceKey) {
      try {
        const { data: bucketList } = await client.storage.listBuckets();
        if (Array.isArray(bucketList)) {
          for (const name of Object.keys(buckets)) {
            buckets[name] = bucketList.some((b) => b.id === name || b.name === name);
          }
        }
      } catch {
        // keep false
      }
    } else {
      for (const name of Object.keys(buckets)) {
        try {
          const { error } = await client.storage.from(name).list('', { limit: 1 });
          buckets[name] = !error || !/not found/i.test(error.message);
        } catch {
          buckets[name] = false;
        }
      }
    }

    const allTablesReady = Object.values(tables).every(Boolean);
    const allBucketsReady = Object.values(buckets).every(Boolean);

    res.json({
      configured: true,
      connected: true,
      ready: allTablesReady && allBucketsReady,
      tables,
      buckets,
    });
  });

  // Code-level Private Owner Password Routes (zero database or Supabase Auth dependency)
  app.get('/api/owner/auth-status', (_req: Request, res: Response) => {
    const envPasscode = getConfiguredEnvPasscode();
    const needsClaim = !envPasscode && !claimedPasscodeHash;
    res.json({
      passcodeConfigured: !needsClaim,
      needsClaim,
    });
  });

  app.post('/api/owner/claim', (req: Request, res: Response) => {
    const envPasscode = getConfiguredEnvPasscode();
    if (envPasscode || claimedPasscodeHash) {
      res.status(409).json({ error: 'Owner password is already configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6) {
      res.status(400).json({ error: 'Choose a password with at least 6 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedPasscodeSalt = salt;
    claimedPasscodeHash = hash;

    const token = createOwnerBearerToken();
    res.json({ authorized: true, token });
  });

  app.post('/api/owner/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = getConfiguredEnvPasscode();
    let valid = false;

    if (envPasscode) {
      valid = verifyPasswordAgainstEnv(password, envPasscode);
    } else if (claimedPasscodeHash) {
      valid = verifyPasswordAgainstClaim(password);
    } else {
      res.status(409).json({ error: 'No owner password has been set yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    const token = createOwnerBearerToken();
    res.json({ authorized: true, token });
  });

  app.post('/api/owner/verify', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ authorized: false });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!verifyOwnerBearerToken(token)) {
      res.status(401).json({ authorized: false });
      return;
    }
    res.json({ authorized: true });
  });

  // Protected Supabase Storage & Database Admin Operations (gated by verified owner Bearer token)
  app.post('/api/owner/storage/signed-upload', requireOwnerToken, async (req: Request, res: Response) => {
    const admin = getAdminSupabaseClient();
    if (!admin) {
      res.status(503).json({
        error:
          'Supabase Storage uploads require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment variables.',
      });
      return;
    }

    const bucket = typeof req.body?.bucket === 'string' ? req.body.bucket : '';
    const filePath = req.body?.filePath;

    if (!ALLOWED_BUCKETS.has(bucket) || !isSafeStoragePath(filePath)) {
      res.status(400).json({ error: 'Invalid storage bucket or file path.' });
      return;
    }

    const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(filePath);
    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Could not create signed upload URL.' });
      return;
    }

    res.json({
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
    });
  });

  app.post('/api/owner/storage/remove', requireOwnerToken, async (req: Request, res: Response) => {
    const admin = getAdminSupabaseClient();
    if (!admin) {
      res.status(503).json({ error: 'Supabase is not configured on the server.' });
      return;
    }

    const bucket = typeof req.body?.bucket === 'string' ? req.body.bucket : '';
    const paths = Array.isArray(req.body?.paths)
      ? req.body.paths.filter((p: unknown): p is string => isSafeStoragePath(p))
      : [];

    if (!ALLOWED_BUCKETS.has(bucket) || paths.length === 0) {
      res.status(400).json({ error: 'Invalid storage removal request.' });
      return;
    }

    const { error } = await admin.storage.from(bucket).remove(paths);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.json({ ok: true });
  });

  app.post('/api/owner/site-asset', requireOwnerToken, async (req: Request, res: Response) => {
    const admin = getAdminSupabaseClient();
    if (!admin) {
      res.status(503).json({ error: 'Supabase is not configured on the server.' });
      return;
    }

    const assetType = req.body?.assetType;
    const filePath = req.body?.filePath;

    if (
      (assetType !== 'homepage_background_video' && assetType !== 'sell_with_me_profile') ||
      !isSafeStoragePath(filePath)
    ) {
      res.status(400).json({ error: 'Invalid asset type or file path.' });
      return;
    }

    const bucket =
      assetType === 'homepage_background_video' ? 'homepage-background' : 'sell-with-me-profile';

    const { data: existing } = await admin
      .from('site_assets')
      .select('file_path')
      .eq('asset_type', assetType)
      .maybeSingle();

    const oldFilePath = existing?.file_path as string | undefined;

    const { error: upsertError } = await admin
      .from('site_assets')
      .upsert({ asset_type: assetType, file_path: filePath }, { onConflict: 'asset_type' });

    if (upsertError) {
      await admin.storage.from(bucket).remove([filePath]);
      res.status(500).json({ error: `Database save failed: ${upsertError.message}` });
      return;
    }

    if (oldFilePath && oldFilePath !== filePath) {
      await admin.storage.from(bucket).remove([oldFilePath]);
    }

    res.json({ ok: true });
  });

  app.delete('/api/owner/site-asset', requireOwnerToken, async (req: Request, res: Response) => {
    const admin = getAdminSupabaseClient();
    if (!admin) {
      res.status(503).json({ error: 'Supabase is not configured on the server.' });
      return;
    }

    const assetType = req.body?.assetType;
    const filePath = req.body?.filePath;

    if (assetType !== 'homepage_background_video' && assetType !== 'sell_with_me_profile') {
      res.status(400).json({ error: 'Invalid asset type.' });
      return;
    }

    const bucket =
      assetType === 'homepage_background_video' ? 'homepage-background' : 'sell-with-me-profile';

    if (isSafeStoragePath(filePath)) {
      const { error: storageError } = await admin.storage.from(bucket).remove([filePath]);
      if (storageError) {
        res.status(500).json({ error: `Failed to remove file from storage: ${storageError.message}` });
        return;
      }
    }

    const { error: dbError } = await admin
      .from('site_assets')
      .delete()
      .eq('asset_type', assetType);

    if (dbError) {
      res.status(500).json({ error: `Failed to remove asset record: ${dbError.message}` });
      return;
    }

    res.json({ ok: true });
  });

  app.post('/api/owner/properties/draft', requireOwnerToken, async (req: Request, res: Response) => {
    const admin = getAdminSupabaseClient();
    if (!admin) {
      res.status(503).json({
        error:
          'Supabase uploads require SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment variables.',
      });
      return;
    }

    const price = typeof req.body?.price === 'string' ? req.body.price.trim() : '';
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (!price || !location || !description) {
      res.status(400).json({ error: 'Property price, location, and description are required.' });
      return;
    }

    const { data, error } = await admin
      .from('properties')
      .insert({ price, location, description, published: false })
      .select('id')
      .single();

    if (error || !data) {
      res.status(500).json({ error: error?.message || 'Could not create property draft.' });
      return;
    }

    res.json({ id: data.id });
  });

  app.post(
    '/api/owner/properties/:id/publish',
    requireOwnerToken,
    async (req: Request, res: Response) => {
      const admin = getAdminSupabaseClient();
      if (!admin) {
        res.status(503).json({ error: 'Supabase is not configured on the server.' });
        return;
      }

      const propertyId = String(req.params.id || '').trim();
      const mediaItems = Array.isArray(req.body?.mediaItems) ? req.body.mediaItems : [];

      if (!propertyId || mediaItems.length === 0) {
        res.status(400).json({ error: 'Invalid property or missing media items.' });
        return;
      }

      const records: Array<{
        property_id: string;
        file_path: string;
        media_type: 'image' | 'video';
        display_order: number;
      }> = [];

      for (let i = 0; i < mediaItems.length; i++) {
        const item = mediaItems[i];
        if (
          !isSafeStoragePath(item?.filePath) ||
          (item?.mediaType !== 'image' && item?.mediaType !== 'video')
        ) {
          res.status(400).json({ error: 'Invalid media item descriptor.' });
          return;
        }
        records.push({
          property_id: propertyId,
          file_path: item.filePath,
          media_type: item.mediaType,
          display_order: i,
        });
      }

      const { error: mediaError } = await admin.from('property_media').insert(records);
      if (mediaError) {
        res.status(500).json({ error: `Could not save property media: ${mediaError.message}` });
        return;
      }

      const { error: pubError } = await admin
        .from('properties')
        .update({ published: true })
        .eq('id', propertyId);

      if (pubError) {
        res.status(500).json({ error: `Could not publish property: ${pubError.message}` });
        return;
      }

      res.json({ ok: true });
    }
  );

  app.delete('/api/owner/properties/:id', requireOwnerToken, async (req: Request, res: Response) => {
    const admin = getAdminSupabaseClient();
    if (!admin) {
      res.status(503).json({ error: 'Supabase is not configured on the server.' });
      return;
    }

    const propertyId = String(req.params.id || '').trim();
    if (!propertyId) {
      res.status(400).json({ error: 'Property ID required.' });
      return;
    }

    const { data: mediaRows, error: fetchMediaError } = await admin
      .from('property_media')
      .select('file_path')
      .eq('property_id', propertyId);

    if (fetchMediaError) {
      res.status(500).json({ error: fetchMediaError.message });
      return;
    }

    const filePaths = (mediaRows || [])
      .map((m) => m.file_path as string)
      .filter((p) => isSafeStoragePath(p));

    if (filePaths.length > 0) {
      const { error: storageError } = await admin.storage
        .from('property-media')
        .remove(filePaths);
      if (storageError) {
        res.status(500).json({
          error: `Failed to delete property media files: ${storageError.message}`,
        });
        return;
      }
    }

    const { error: deleteError } = await admin.from('properties').delete().eq('id', propertyId);
    if (deleteError) {
      res.status(500).json({ error: `Failed to delete property: ${deleteError.message}` });
      return;
    }

    res.json({ ok: true });
  });

  return app;
}
