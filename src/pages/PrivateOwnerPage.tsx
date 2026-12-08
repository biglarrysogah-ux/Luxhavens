import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Lock,
  LogOut,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import {
  StagedPropertyMedia,
  createPropertyListing,
  deleteHomepageBackgroundVideo,
  deletePropertyListing,
  deleteSellWithMeProfile,
  uploadHomepageBackgroundVideo,
  uploadSellWithMeProfile,
} from '../lib/luxhavenService';
import { fetchSupabaseHealth } from '../lib/supabaseClient';
import type {
  PropertyWithMedia,
  SiteAssetsState,
  SupabaseHealthStatus,
} from '../types/luxhaven';

type OwnerDestination = 'homepage' | 'properties' | 'sell';

interface PrivateOwnerPageProps {
  assets: SiteAssetsState;
  properties: PropertyWithMedia[];
  supabaseConfigured: boolean;
  ownerToken: string | null;
  onOwnerTokenChange: (token: string | null) => void;
  onRefreshData: () => Promise<void>;
}

interface PendingDeleteState {
  type: 'homepage_video' | 'sell_profile' | 'property';
  title: string;
  description: string;
  property?: PropertyWithMedia;
}

export function PrivateOwnerPage({
  assets,
  properties,
  supabaseConfigured,
  ownerToken,
  onOwnerTokenChange,
  onRefreshData,
}: PrivateOwnerPageProps) {
  const [authChecking, setAuthChecking] = useState(true);
  const [needsClaim, setNeedsClaim] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [health, setHealth] = useState<SupabaseHealthStatus | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const [activeDestination, setActiveDestination] = useState<OwnerDestination>('homepage');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Homepage video upload state
  const [homepageVideoFile, setHomepageVideoFile] = useState<File | null>(null);
  const [homepageUploading, setHomepageUploading] = useState(false);
  const [homepageProgress, setHomepageProgress] = useState(0);

  // Sell With Me profile upload state
  const [sellImageFile, setSellImageFile] = useState<File | null>(null);
  const [sellUploading, setSellUploading] = useState(false);
  const [sellProgress, setSellProgress] = useState(0);

  // Property creation state
  const [propPrice, setPropPrice] = useState('');
  const [propLocation, setPropLocation] = useState('');
  const [propDescription, setPropDescription] = useState('');
  const [stagedMedia, setStagedMedia] = useState<Array<StagedPropertyMedia & { previewUrl: string }>>(
    []
  );
  const [propUploading, setPropUploading] = useState(false);
  const [propProgressText, setPropProgressText] = useState('');
  const [propProgressPercent, setPropProgressPercent] = useState(0);

  // Delete confirmation modal state
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteState | null>(null);
  const [deleting, setDeleting] = useState(false);

  const verifyOwnerSession = useCallback(async () => {
    setAuthChecking(true);
    setAuthError(null);

    try {
      const healthStatus = await fetchSupabaseHealth();
      setHealth(healthStatus);
    } catch {
      // health endpoint failure shouldn't affect password check
    }

    try {
      const statusRes = await fetch('/api/owner/auth-status');
      const statusData = (await statusRes.json()) as {
        passcodeConfigured?: boolean;
        needsClaim?: boolean;
      };
      setNeedsClaim(Boolean(statusData.needsClaim));
    } catch {
      setNeedsClaim(false);
    }

    if (!ownerToken) {
      setIsAuthorized(false);
      setAuthChecking(false);
      return;
    }

    try {
      const verifyRes = await fetch('/api/owner/verify', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
        },
      });
      const verifyData = (await verifyRes.json()) as { authorized: boolean };

      if (verifyRes.ok && verifyData.authorized) {
        setIsAuthorized(true);
      } else {
        setIsAuthorized(false);
        onOwnerTokenChange(null);
      }
    } catch {
      setIsAuthorized(false);
    } finally {
      setAuthChecking(false);
    }
  }, [ownerToken, onOwnerTokenChange]);

  useEffect(() => {
    verifyOwnerSession();
  }, [verifyOwnerSession]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      for (const item of stagedMedia) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, [stagedMedia]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setFeedback(null);

    if (needsClaim) {
      if (loginPassword.length < 6) {
        setAuthError('Please choose a password with at least 6 characters.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setSigningIn(true);
    try {
      const endpoint = needsClaim ? '/api/owner/claim' : '/api/owner/login';
      const loginRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword }),
      });

      const loginData = (await loginRes.json()) as {
        authorized?: boolean;
        token?: string;
        error?: string;
      };

      if (!loginRes.ok || !loginData.authorized || !loginData.token) {
        setAuthError(loginData.error || 'Incorrect password.');
        setSigningIn(false);
        return;
      }

      setLoginPassword('');
      setConfirmPassword('');
      setNeedsClaim(false);
      onOwnerTokenChange(loginData.token);
      setIsAuthorized(true);
      await onRefreshData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = () => {
    onOwnerTokenChange(null);
    setIsAuthorized(false);
    setFeedback(null);
  };

  const handleCopySchemaSql = async () => {
    try {
      const res = await fetch('/api/schema');
      const data = (await res.json()) as { sql?: string };
      if (data.sql) {
        await navigator.clipboard.writeText(data.sql);
        setCopiedSql(true);
        setTimeout(() => setCopiedSql(false), 2500);
      }
    } catch {
      setAuthError('Could not copy schema SQL. Inspect /supabase/schema.sql directly.');
    }
  };

  const handleHomepageVideoUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!homepageVideoFile || !ownerToken) {
      setFeedback({ type: 'error', text: 'Please select a video file first.' });
      return;
    }

    setFeedback(null);
    setHomepageUploading(true);
    setHomepageProgress(0);

    try {
      await uploadHomepageBackgroundVideo(ownerToken, homepageVideoFile, (pct) => {
        setHomepageProgress(pct);
      });
      await onRefreshData();
      setHomepageVideoFile(null);
      setFeedback({
        type: 'success',
        text: 'Homepage background video uploaded to Supabase and applied to both Homepage and Sell With Me.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload homepage background video.',
      });
    } finally {
      setHomepageUploading(false);
    }
  };

  const handleSellProfileUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!sellImageFile || !ownerToken) {
      setFeedback({ type: 'error', text: 'Please select an image file first.' });
      return;
    }

    setFeedback(null);
    setSellUploading(true);
    setSellProgress(0);

    try {
      await uploadSellWithMeProfile(ownerToken, sellImageFile, (pct) => {
        setSellProgress(pct);
      });
      await onRefreshData();
      setSellImageFile(null);
      setFeedback({
        type: 'success',
        text: 'Owner photograph uploaded to Supabase and published on Sell With Me.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload owner photograph.',
      });
    } finally {
      setSellUploading(false);
    }
  };

  const handleAddPropertyFiles = (e: ChangeEvent<HTMLInputElement>, mediaType: 'image' | 'video') => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const nextItems = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      mediaType,
      previewUrl: URL.createObjectURL(file),
    }));

    setStagedMedia((prev) => [...prev, ...nextItems]);
    e.target.value = '';
  };

  const handleMoveStaged = (index: number, direction: -1 | 1) => {
    setStagedMedia((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleRemoveStaged = (id: string) => {
    setStagedMedia((prev) => {
      const found = prev.find((item) => item.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handlePublishProperty = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!propPrice.trim() || !propLocation.trim() || !propDescription.trim()) {
      setFeedback({
        type: 'error',
        text: 'Property price, location, and description are all required.',
      });
      return;
    }

    if (stagedMedia.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Please attach at least one image or video for this property.',
      });
      return;
    }

    setPropUploading(true);
    setPropProgressPercent(0);
    setPropProgressText('Preparing property listing...');

    try {
      if (!ownerToken) {
        throw new Error('Owner authentication required.');
      }
      await createPropertyListing(
        ownerToken,
        {
          price: propPrice,
          location: propLocation,
          description: propDescription,
          mediaItems: stagedMedia.map(({ id, file, mediaType }) => ({
            id,
            file,
            mediaType,
          })),
        },
        (status) => {
          setPropProgressPercent(status.overallPercent);
          setPropProgressText(
            `Uploading file ${status.currentFile} of ${status.totalFiles} (${status.filePercent}%)`
          );
        }
      );

      for (const item of stagedMedia) {
        URL.revokeObjectURL(item.previewUrl);
      }
      setStagedMedia([]);
      setPropPrice('');
      setPropLocation('');
      setPropDescription('');
      await onRefreshData();

      setFeedback({
        type: 'success',
        text: 'Property listing and all associated media uploaded and published to Properties Available.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Property publication failed.',
      });
    } finally {
      setPropUploading(false);
      setPropProgressText('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || !ownerToken) return;
    setDeleting(true);
    setFeedback(null);

    try {
      if (pendingDelete.type === 'homepage_video' && assets.homepageVideoPath) {
        await deleteHomepageBackgroundVideo(ownerToken, assets.homepageVideoPath);
        setFeedback({
          type: 'success',
          text: 'Homepage background video removed from Storage and database (updated on Homepage and Sell With Me).',
        });
      } else if (pendingDelete.type === 'sell_profile' && assets.sellProfilePath) {
        await deleteSellWithMeProfile(ownerToken, assets.sellProfilePath);
        setFeedback({
          type: 'success',
          text: 'Sell With Me photograph deleted from Storage and database.',
        });
      } else if (pendingDelete.type === 'property' && pendingDelete.property) {
        await deletePropertyListing(ownerToken, pendingDelete.property);
        setFeedback({
          type: 'success',
          text: `Deleted "${pendingDelete.property.location}" and all associated media files.`,
        });
      }
      await onRefreshData();
      setPendingDelete(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Deletion failed.',
      });
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const schemaNeedsSetup = useMemo(() => {
    if (!health) return false;
    if (!health.configured) return true;
    return health.ready === false;
  }, [health]);

  if (authChecking) {
    return (
      <div className="min-h-[75vh] bg-[#080F20] flex items-center justify-center px-4">
        <p className="text-xs tracking-[0.2em] uppercase text-[#8C96AA]">
          Verifying Private Owner access...
        </p>
      </div>
    );
  }

  // Unauthenticated / Unauthorized Gate
  if (!isAuthorized) {
    return (
      <div className="min-h-[80vh] bg-[#080F20] py-16 sm:py-24 px-5 sm:px-8 flex items-center">
        <div className="max-w-md mx-auto w-full space-y-6 lux-fade-in">
          <div className="bg-[#111B32] border border-[#1E2E4E] rounded-sm p-7 sm:p-9 shadow-2xl">
            <div className="text-center space-y-3 mb-8">
              <div className="w-11 h-11 mx-auto rounded-sm bg-[#0B1325] border border-[#243658] flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-wide text-[#F4F1E9]">
                Private <span className="italic text-[#D4AF37]">Owner</span>
              </h1>
              <div className="w-8 h-px bg-[#D4AF37]/65 mx-auto" aria-hidden="true" />
              <p className="hidden text-xs text-slate-400">
                Supabase Authenticated Administration
              </p>
            </div>

            {!supabaseConfigured && (
              <div className="hidden mb-6 p-4 rounded-sm bg-amber-950/50 border border-amber-800/70 text-xs sm:text-sm text-amber-200 leading-relaxed">
                Supabase environment variables are not configured yet. Add <code className="font-mono">SUPABASE_URL</code> and <code className="font-mono">SUPABASE_ANON_KEY</code> in your AI Studio Secrets panel and restart the server.
              </div>
            )}

            <form onSubmit={handleSignIn} className="space-y-5">
              <div>
                <label
                  htmlFor="owner-password"
                  className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
                >
                  {needsClaim ? 'Set Owner Password' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="owner-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={needsClaim ? 'Choose your owner password' : 'Enter password'}
                    className="w-full h-12 pl-4 pr-11 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C96AA] hover:text-[#D4AF37] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {needsClaim && (
                <div>
                  <label
                    htmlFor="owner-password-confirm"
                    className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="owner-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm owner password"
                    className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
                  />
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-sm bg-red-950/60 border border-red-800/70 text-xs sm:text-sm text-red-200"
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="w-full h-12 rounded-sm bg-[#D4AF37] text-[#080F20] text-xs sm:text-sm tracking-[0.14em] uppercase font-semibold hover:bg-[#E2C15A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {signingIn
                  ? 'Authenticating...'
                  : needsClaim
                  ? 'Set Password & Enter'
                  : 'Access Dashboard'}
              </button>
            </form>
          </div>

          {schemaNeedsSetup && (
            <div className="hidden bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 text-xs text-slate-300 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-white text-sm">Supabase Configuration Status</p>
                <button
                  type="button"
                  onClick={handleCopySchemaSql}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#0B1325] border border-[#243658] text-[#D4AF37] hover:text-white cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedSql ? 'Copied SQL' : 'Copy Schema SQL'}</span>
                </button>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Run <code className="font-mono text-slate-200">supabase/schema.sql</code> in your Supabase SQL Editor, create your owner user in Supabase Auth (with your chosen password), and insert that user into <code className="font-mono text-slate-200">public.authorized_owners</code>.
              </p>
              {health && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#192642]">
                  {Object.entries(health.tables).map(([name, ok]) => (
                    <div key={name} className="flex items-center justify-between">
                      <span className="font-mono">{name}</span>
                      <span className={ok ? 'text-emerald-400' : 'text-amber-300'}>
                        {ok ? 'Ready' : 'Missing'}
                      </span>
                    </div>
                  ))}
                  {Object.entries(health.buckets).map(([name, ok]) => (
                    <div key={name} className="flex items-center justify-between">
                      <span className="font-mono">{name}</span>
                      <span className={ok ? 'text-emerald-400' : 'text-amber-300'}>
                        {ok ? 'Ready' : 'Missing'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Authorized Private Owner Content Management Studio
  return (
    <div className="min-h-[80vh] bg-[#080F20] py-14 sm:py-20">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#192642]">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-wide text-[#F4F1E9]">
              Private Owner <span className="italic text-[#D4AF37]">Studio</span>
            </h1>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-[#243658] bg-[#111B32] text-xs tracking-[0.14em] uppercase font-medium text-[#E6E2D8] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Three Main Upload Destination Buttons (Strictly Homepage, Properties Available, Sell With Me) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={() => {
              setActiveDestination('homepage');
              setFeedback(null);
            }}
            className={`p-6 rounded-sm border text-left transition-colors cursor-pointer ${
              activeDestination === 'homepage'
                ? 'bg-[#15223E] border-[#D4AF37] text-[#F4F1E9]'
                : 'bg-[#111B32] border-[#1E2E4E] text-[#E6E2D8] hover:border-[#344B78]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <Video className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
              <span className="text-[11px] tracking-[0.16em] uppercase text-[#8C96AA]">
                {assets.homepageVideoUrl ? 'Video Active' : 'Empty'}
              </span>
            </div>
            <p className="mt-4 text-xs tracking-[0.16em] uppercase font-semibold text-[#F4F1E9]">
              Upload to Homepage
            </p>
            <p className="mt-1.5 text-xs text-[#8C96AA]">
              Background video shared with Sell With Me
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveDestination('properties');
              setFeedback(null);
            }}
            className={`p-6 rounded-sm border text-left transition-colors cursor-pointer ${
              activeDestination === 'properties'
                ? 'bg-[#15223E] border-[#D4AF37] text-[#F4F1E9]'
                : 'bg-[#111B32] border-[#1E2E4E] text-[#E6E2D8] hover:border-[#344B78]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <Plus className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
              <span className="text-[11px] tracking-[0.16em] uppercase text-[#8C96AA] tabular-nums">
                {properties.length} {properties.length === 1 ? 'Listing' : 'Listings'}
              </span>
            </div>
            <p className="mt-4 text-xs tracking-[0.16em] uppercase font-semibold text-[#F4F1E9]">
              Upload to Properties Available Page
            </p>
            <p className="mt-1.5 text-xs text-[#8C96AA]">
              Create listings with images &amp; videos
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveDestination('sell');
              setFeedback(null);
            }}
            className={`p-6 rounded-sm border text-left transition-colors cursor-pointer ${
              activeDestination === 'sell'
                ? 'bg-[#15223E] border-[#D4AF37] text-[#F4F1E9]'
                : 'bg-[#111B32] border-[#1E2E4E] text-[#E6E2D8] hover:border-[#344B78]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <UserCheck className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
              <span className="text-[11px] tracking-[0.16em] uppercase text-[#8C96AA]">
                {assets.sellProfileUrl ? 'Photo Active' : 'Empty'}
              </span>
            </div>
            <p className="mt-4 text-xs tracking-[0.16em] uppercase font-semibold text-[#F4F1E9]">
              Upload to Sell With Me Page
            </p>
            <p className="mt-1.5 text-xs text-[#8C96AA]">
              Owner profile photograph
            </p>
          </button>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`p-4 rounded-sm border text-sm flex items-start gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                : 'bg-red-950/60 border-red-800 text-red-200'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* DESTINATION 1: HOMEPAGE BACKGROUND VIDEO */}
        {activeDestination === 'homepage' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-8">
              <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#F4F1E9]">
                Homepage <span className="italic text-[#D4AF37]">Background Video</span>
              </h2>
              <p className="mt-2 text-sm text-[#A2ACC0]">
                Upload or replace the background video stored in Supabase Storage (<code className="font-mono text-xs text-[#F4F1E9]">homepage-background</code>). Both the Homepage and Sell With Me page update automatically.
              </p>

              <form onSubmit={handleHomepageVideoUpload} className="mt-6 space-y-5">
                <label className="block border border-dashed border-[#2C3F66] rounded-sm p-6 text-center bg-[#0B1325] hover:border-[#D4AF37] transition-colors cursor-pointer">
                  <Upload className="w-6 h-6 text-[#D4AF37] mx-auto mb-2" aria-hidden="true" />
                  <span className="block text-sm font-medium text-[#F4F1E9]">
                    {homepageVideoFile
                      ? homepageVideoFile.name
                      : 'Select video from phone or computer'}
                  </span>
                  <span className="mt-1 block text-xs text-[#8C96AA]">
                    MP4, MOV, or WebM supported via resumable upload
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    disabled={homepageUploading}
                    onChange={(e) => setHomepageVideoFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>

                {homepageUploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-[#A2ACC0] tabular-nums">
                      <span>Uploading to Supabase Storage...</span>
                      <span>{homepageProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B1325] overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF37] transition-all duration-150"
                        style={{ width: `${homepageProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={homepageUploading || !homepageVideoFile}
                  className="w-full h-12 rounded-sm bg-[#D4AF37] text-[#080F20] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#E2C15A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {homepageUploading
                    ? 'Uploading Video...'
                    : assets.homepageVideoUrl
                    ? 'Replace Homepage Video'
                    : 'Publish Homepage Video'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-2xl font-normal text-[#F4F1E9]">
                  Active <span className="italic text-[#D4AF37]">Video</span>
                </h3>
                {assets.homepageVideoUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: 'homepage_video',
                        title: 'Delete Homepage Background Video?',
                        description:
                          'This permanently deletes the video file from Supabase Storage and removes it from both the Homepage and Sell With Me page.',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-red-950/60 border border-red-800/80 text-xs font-medium text-red-200 hover:bg-red-900/70 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              {assets.homepageVideoUrl ? (
                <div className="mt-5 space-y-3">
                  <div className="aspect-video rounded-sm overflow-hidden border border-[#203052] bg-black">
                    <video
                      key={assets.homepageVideoUrl}
                      src={assets.homepageVideoUrl}
                      controls
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-[#8C96AA] font-mono truncate">
                    {assets.homepageVideoPath}
                  </p>
                </div>
              ) : (
                <div className="mt-5 aspect-video rounded-sm border border-[#1E2E4E] bg-[#0B1325] flex items-center justify-center p-6 text-center text-sm text-[#8C96AA]">
                  No background video has been uploaded yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* DESTINATION 2: PROPERTIES AVAILABLE PAGE */}
        {activeDestination === 'properties' && (
          <div className="space-y-10">
            {/* Property Creation Form */}
            <div className="bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-8">
              <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#F4F1E9]">
                Create &amp; Publish <span className="italic text-[#D4AF37]">Property</span>
              </h2>
              <p className="mt-1.5 text-sm text-[#A2ACC0]">
                Each property stores its own dedicated set of images and videos in Supabase (<code className="font-mono text-xs text-[#F4F1E9]">property-media</code>) and receives an independent slideshow.
              </p>

              <form onSubmit={handlePublishProperty} className="mt-7 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="prop-price"
                      className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
                    >
                      Property Price *
                    </label>
                    <input
                      id="prop-price"
                      type="text"
                      required
                      disabled={propUploading}
                      value={propPrice}
                      onChange={(e) => setPropPrice(e.target.value)}
                      placeholder="Enter property price"
                      className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-location"
                      className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
                    >
                      Property Location *
                    </label>
                    <input
                      id="prop-location"
                      type="text"
                      required
                      disabled={propUploading}
                      value={propLocation}
                      onChange={(e) => setPropLocation(e.target.value)}
                      placeholder="Enter property location"
                      className="w-full h-12 px-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prop-description"
                    className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C96AA] mb-2"
                  >
                    Property Description (What the property has to offer) *
                  </label>
                  <textarea
                    id="prop-description"
                    rows={4}
                    required
                    disabled={propUploading}
                    value={propDescription}
                    onChange={(e) => setPropDescription(e.target.value)}
                    placeholder="Describe bedrooms, architectural features, amenities, lot size, and highlights..."
                    className="w-full p-4 rounded-sm bg-[#0B1325] border border-[#203052] text-sm text-[#F4F1E9] placeholder:text-[#5B6780] focus:outline-none focus:border-[#D4AF37] transition-colors"
                  />
                </div>

                {/* Media Pickers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex items-center justify-center gap-2.5 p-4 rounded-sm border border-dashed border-[#2C3F66] bg-[#0B1325] text-xs tracking-[0.14em] uppercase font-medium text-[#E6E2D8] hover:border-[#D4AF37] transition-colors cursor-pointer">
                    <ImageIcon className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                    <span>Add Property Images (Multiple)</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={propUploading}
                      onChange={(e) => handleAddPropertyFiles(e, 'image')}
                      className="sr-only"
                    />
                  </label>

                  <label className="flex items-center justify-center gap-2.5 p-4 rounded-sm border border-dashed border-[#2C3F66] bg-[#0B1325] text-xs tracking-[0.14em] uppercase font-medium text-[#E6E2D8] hover:border-[#D4AF37] transition-colors cursor-pointer">
                    <Film className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                    <span>Add Property Videos (Multiple)</span>
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      disabled={propUploading}
                      onChange={(e) => handleAddPropertyFiles(e, 'video')}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Staged Media Preview & Reorder Grid */}
                {stagedMedia.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-[#A2ACC0] tabular-nums">
                      Selected Media for This Property ({stagedMedia.length} files — ordered for slideshow)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {stagedMedia.map((item, idx) => (
                        <div
                          key={item.id}
                          className="rounded-sm overflow-hidden border border-[#203052] bg-[#0B1325] flex flex-col"
                        >
                          <div className="relative aspect-[4/3] bg-black">
                            {item.mediaType === 'video' ? (
                              <video
                                src={item.previewUrl}
                                muted
                                playsInline
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="w-full h-full object-cover"
                              />
                            )}
                            <button
                              type="button"
                              disabled={propUploading}
                              onClick={() => handleRemoveStaged(item.id)}
                              aria-label={`Remove ${item.file.name}`}
                              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-sm bg-[#080F20]/85 text-[#F4F1E9] flex items-center justify-center hover:bg-red-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="px-2 py-1.5 flex items-center justify-between gap-1 text-xs text-[#A2ACC0]">
                            <span className="tabular-nums">#{idx + 1}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={propUploading || idx === 0}
                                onClick={() => handleMoveStaged(idx, -1)}
                                aria-label="Move earlier"
                                className="p-1 rounded-sm hover:bg-[#192847] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={propUploading || idx === stagedMedia.length - 1}
                                onClick={() => handleMoveStaged(idx, 1)}
                                aria-label="Move later"
                                className="p-1 rounded-sm hover:bg-[#192847] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {propUploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-[#A2ACC0] tabular-nums">
                      <span>{propProgressText}</span>
                      <span>{propProgressPercent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B1325] overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF37] transition-all duration-150"
                        style={{ width: `${propProgressPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={propUploading}
                  className="w-full sm:w-auto px-8 h-12 rounded-sm bg-[#D4AF37] text-[#080F20] text-xs sm:text-sm tracking-[0.14em] uppercase font-semibold hover:bg-[#E2C15A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {propUploading ? 'Publishing Property...' : 'Upload & Publish Property'}
                </button>
              </form>
            </div>

            {/* Existing Published Properties Management */}
            <div className="bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-8">
              <h3 className="font-display text-2xl sm:text-3xl font-normal text-[#F4F1E9]">
                Published <span className="italic text-[#D4AF37]">Properties</span> ({properties.length})
              </h3>
              <p className="mt-1.5 text-sm text-[#8C96AA]">
                Deleting a property removes both its listing record and all stored images and videos from Supabase.
              </p>

              {properties.length === 0 ? (
                <p className="mt-6 text-sm text-[#8C96AA]">
                  No properties are currently published.
                </p>
              ) : (
                <div className="mt-6 divide-y divide-[#192642]">
                  {properties.map((prop) => {
                    const thumb = prop.media[0];
                    return (
                      <div
                        key={prop.id}
                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="w-24 h-16 rounded-sm overflow-hidden border border-[#203052] bg-[#060B17] shrink-0">
                            {thumb ? (
                              thumb.media_type === 'video' ? (
                                <video
                                  src={thumb.public_url}
                                  muted
                                  playsInline
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <img
                                  src={thumb.public_url}
                                  alt={prop.location}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              )
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-xl font-semibold text-[#D4AF37] tabular-nums">
                              {prop.price}
                            </p>
                            <p className="text-sm font-medium text-[#F4F1E9] truncate">
                              {prop.location}
                            </p>
                            <p className="mt-0.5 text-xs text-[#8C96AA] tabular-nums">
                              {prop.media.length} media{' '}
                              {prop.media.length === 1 ? 'file' : 'files'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              type: 'property',
                              property: prop,
                              title: `Delete "${prop.location}"?`,
                              description: `This permanently deletes the listing and all ${prop.media.length} associated media files from Supabase Storage and PostgreSQL.`,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-red-950/60 border border-red-800/80 text-xs font-medium text-red-200 hover:bg-red-900/70 self-start sm:self-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete Property</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* DESTINATION 3: SELL WITH ME PROFILE PHOTOGRAPH */}
        {activeDestination === 'sell' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-8">
              <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#F4F1E9]">
                Sell With Me <span className="italic text-[#D4AF37]">Photograph</span>
              </h2>
              <p className="mt-2 text-sm text-[#A2ACC0]">
                Upload your personal photograph to Supabase Storage (<code className="font-mono text-xs text-[#F4F1E9]">sell-with-me-profile</code>). It will appear at the bottom of the Sell With Me page.
              </p>

              <form onSubmit={handleSellProfileUpload} className="mt-6 space-y-5">
                <label className="block border border-dashed border-[#2C3F66] rounded-sm p-6 text-center bg-[#0B1325] hover:border-[#D4AF37] transition-colors cursor-pointer">
                  <Upload className="w-6 h-6 text-[#D4AF37] mx-auto mb-2" aria-hidden="true" />
                  <span className="block text-sm font-medium text-[#F4F1E9]">
                    {sellImageFile
                      ? sellImageFile.name
                      : 'Select photograph from phone or computer'}
                  </span>
                  <span className="mt-1 block text-xs text-[#8C96AA]">
                    JPG, PNG, or WebP portrait image
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={sellUploading}
                    onChange={(e) => setSellImageFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>

                {sellUploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-[#A2ACC0] tabular-nums">
                      <span>Uploading photograph...</span>
                      <span>{sellProgress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#0B1325] overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF37] transition-all duration-150"
                        style={{ width: `${sellProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sellUploading || !sellImageFile}
                  className="w-full h-12 rounded-sm bg-[#D4AF37] text-[#080F20] text-xs tracking-[0.14em] uppercase font-semibold hover:bg-[#E2C15A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {sellUploading
                    ? 'Uploading Photograph...'
                    : assets.sellProfileUrl
                    ? 'Replace Owner Photograph'
                    : 'Publish Owner Photograph'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 bg-[#111B32] border border-[#1E2E4E] rounded-sm p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-2xl font-normal text-[#F4F1E9]">
                  Current <span className="italic text-[#D4AF37]">Photograph</span>
                </h3>
                {assets.sellProfileUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: 'sell_profile',
                        title: 'Delete Sell With Me Photograph?',
                        description:
                          'This permanently removes your photograph from Supabase Storage and clears the photo section on the Sell With Me page.',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-red-950/60 border border-red-800/80 text-xs font-medium text-red-200 hover:bg-red-900/70 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              {assets.sellProfileUrl ? (
                <div className="mt-5 space-y-3">
                  <div className="w-56 aspect-[4/5] rounded-sm overflow-hidden border border-[#203052] bg-[#060B17]">
                    <img
                      src={assets.sellProfileUrl}
                      alt="Uploaded Luxhaven Realty owner portrait"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-[#8C96AA] font-mono truncate">
                    {assets.sellProfilePath}
                  </p>
                </div>
              ) : (
                <div className="mt-5 h-56 rounded-sm border border-[#1E2E4E] bg-[#0B1325] flex items-center justify-center p-6 text-center text-sm text-[#8C96AA]">
                  No owner photograph has been uploaded yet. The Sell With Me photo area remains blank.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title || ''}
        description={pendingDelete?.description || ''}
        deleting={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
