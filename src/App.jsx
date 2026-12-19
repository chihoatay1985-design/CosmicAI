import { useEffect, useRef, useState } from 'react';
import AdminPage from './components/AdminPage';
import AiProcessPage from './components/AiProcessPage';
import ComicReader from './components/ComicReader';
import Header from './components/Header';
import HomePage from './components/HomePage';
import { aiProcessData, comicData, comicPages } from './data/mockComic';
import { fetchLatestComic, supabase } from './lib/supabase';

const COMIC_CACHE_KEY = 'comicsai-latest-comic-v1';
const COMIC_CACHE_SCHEMA_VERSION = 1;

function readCachedComic() {
  if (typeof window === 'undefined' || !supabase) return null;
  try {
    const raw = localStorage.getItem(COMIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed?.schemaVersion !== COMIC_CACHE_SCHEMA_VERSION ||
      !parsed?.comic?.id ||
      !parsed?.comic?.coverUrl ||
      !Array.isArray(parsed?.pages) ||
      parsed.pages.length === 0
    ) {
      return null;
    }
    return { comic: parsed.comic, pages: parsed.pages };
  } catch {
    return null;
  }
}

function writeCachedComic(comic, pages) {
  if (typeof window === 'undefined' || !comic?.id || !Array.isArray(pages) || pages.length === 0) {
    return;
  }
  try {
    localStorage.setItem(
      COMIC_CACHE_KEY,
      JSON.stringify({
        schemaVersion: COMIC_CACHE_SCHEMA_VERSION,
        comic,
        pages,
      })
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function getComicSignature(comic, pages) {
  if (!comic) return '';
  const pageSig = Array.isArray(pages)
    ? pages.map((p) => `${p.id ?? p.page_number}:${p.image_url}`).join('|')
    : '';
  return `${comic.id}|${comic.title}|${comic.author}|${comic.description}|${comic.coverUrl}|${pageSig}`;
}

export default function App() {
  const [pathname, setPathname] = useState(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname;
  });
  const [activeTab, setActiveTab] = useState('home');
  const [initialCache] = useState(() => readCachedComic());
  const [comic, setComic] = useState(() => {
    if (!supabase) return comicData;
    return initialCache?.comic ?? null;
  });
  const [pages, setPages] = useState(() => {
    if (!supabase) return comicPages;
    return initialCache?.pages ?? [];
  });
  const [isComicLoading, setIsComicLoading] = useState(() => {
    if (!supabase) return false;
    return !initialCache;
  });
  const lastComicSigRef = useRef(
    initialCache ? getComicSignature(initialCache.comic, initialCache.pages) : ''
  );
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('comicsai-theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('comicsai-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('comicsai-theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  useEffect(() => {
    if (isAdminRoute) return;

    if (!supabase) {
      setComic(comicData);
      setPages(comicPages);
      setIsComicLoading(false);
      return;
    }

    let cancelled = false;
    fetchLatestComic().then((result) => {
      if (cancelled) return;
      if (result && result.comic && Array.isArray(result.pages) && result.pages.length > 0) {
        const nextComic = {
          ...result.comic,
          coverUrl: result.comic.coverUrl || comicData.coverUrl,
        };
        const nextPages = result.pages;
        const nextSig = getComicSignature(nextComic, nextPages);

        if (nextSig !== lastComicSigRef.current) {
          lastComicSigRef.current = nextSig;
          setComic(nextComic);
          setPages(nextPages);
          writeCachedComic(nextComic, nextPages);
        }
      } else {
        setComic((prev) => prev ?? comicData);
        setPages((prev) => (prev && prev.length > 0 ? prev : comicPages));
      }
      setIsComicLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [isAdminRoute]);

  const handleBackToReader = () => {
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setPathname('/');
  };

  const footer = (
    <footer className="border-t border-[#EAE6DF] px-4 py-6 dark:border-[#2E2C29]">
      <div className="mx-auto max-w-6xl text-sm text-[#6E6A63] dark:text-[#9C978F]">
        © 2026 Phúc Lâm. All rights reserved.
      </div>
    </footer>
  );

  if (isAdminRoute) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#2D2A26] transition-colors duration-200 dark:bg-[#141413] dark:text-[#F2EFE9]">
        <div className="flex flex-1 flex-col">
          <AdminPage onBackToReader={handleBackToReader} />
        </div>
        {footer}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#2D2A26] transition-colors duration-200 dark:bg-[#141413] dark:text-[#F2EFE9]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      <div key={activeTab} className="tab-fade-in flex flex-1 flex-col">
        {activeTab === 'home' && (
          <HomePage
            comic={comic}
            isLoading={isComicLoading}
            onStartReading={() => setActiveTab('reader')}
            onViewAiProcess={() => setActiveTab('ai-process')}
          />
        )}

        {activeTab === 'reader' && (
          <ComicReader comic={comic} pages={pages} isLoading={isComicLoading} />
        )}

        {activeTab === 'ai-process' && (
          <AiProcessPage
            data={aiProcessData}
            onStartReading={() => setActiveTab('reader')}
          />
        )}
      </div>

      {activeTab !== 'reader' && footer}
    </div>
  );
}
