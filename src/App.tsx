import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { fetchPublishedProperties, fetchSiteAssets } from './lib/luxhavenService';
import { BookTourPage } from './pages/BookTourPage';
import { HomePage } from './pages/HomePage';
import { PrivateOwnerPage } from './pages/PrivateOwnerPage';
import { PropertiesPage } from './pages/PropertiesPage';
import { SellWithMePage } from './pages/SellWithMePage';
import type { PageRoute, PropertyWithMedia, SiteAssetsState } from './types/luxhaven';

function getPageFromPathname(pathname: string): PageRoute {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/properties' || clean === '/properties-available') return 'properties';
  if (clean === '/sell' || clean === '/sell-with-me') return 'sell';
  if (clean === '/tour' || clean === '/book-a-tour') return 'tour';
  if (clean === '/owner' || clean === '/private-owner') return 'owner';
  return 'home';
}

function getPathForPage(page: PageRoute): string {
  switch (page) {
    case 'properties':
      return '/properties';
    case 'sell':
      return '/sell-with-me';
    case 'tour':
      return '/book-a-tour';
    case 'owner':
      return '/owner';
    default:
      return '/';
  }
}

const INITIAL_ASSETS: SiteAssetsState = {
  homepageVideoUrl: null,
  homepageVideoPath: null,
  homepageVideoUpdatedAt: null,
  sellProfileUrl: null,
  sellProfilePath: null,
  sellProfileUpdatedAt: null,
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    getPageFromPathname(window.location.pathname)
  );

  const [assets, setAssets] = useState<SiteAssetsState>(INITIAL_ASSETS);
  const [properties, setProperties] = useState<PropertyWithMedia[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = useState(true);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);

  const loadWebsiteData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [assetsResult, propsResult] = await Promise.all([
        fetchSiteAssets(),
        fetchPublishedProperties(),
      ]);

      setSupabaseConfigured(assetsResult.configured && propsResult.configured);
      setAssets(assetsResult.assets);
      setProperties(propsResult.properties);

      const err = assetsResult.error || propsResult.error || null;
      setDataError(err);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to reach Supabase.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadWebsiteData();
  }, [loadWebsiteData]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(getPageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = useCallback((page: PageRoute) => {
    const targetPath = getPathForPage(page);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#080F20] text-[#F4F1E9]">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            assets={assets}
            properties={properties}
            loadingData={loadingData}
            dataError={dataError}
          />
        )}

        {currentPage === 'properties' && (
          <PropertiesPage
            properties={properties}
            loadingData={loadingData}
            dataError={dataError}
          />
        )}

        {currentPage === 'sell' && <SellWithMePage assets={assets} />}

        {currentPage === 'tour' && (
          <BookTourPage properties={properties} loadingData={loadingData} />
        )}

        {currentPage === 'owner' && (
          <PrivateOwnerPage
            assets={assets}
            properties={properties}
            supabaseConfigured={supabaseConfigured}
            ownerToken={ownerToken}
            onOwnerTokenChange={setOwnerToken}
            onRefreshData={loadWebsiteData}
          />
        )}
      </main>

      <Footer currentPage={currentPage} onNavigate={handleNavigate} />
    </div>
  );
}
