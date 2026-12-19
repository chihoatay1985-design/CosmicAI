import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Rows3,
} from 'lucide-react';
import BookSpreadView from './BookSpreadView';
import VerticalScrollView from './VerticalScrollView';

/**
 * Build spreads for Book mode:
 * Page 1 alone on the right (front cover),
 * then pairs 2-3, 4-5, 6-7,
 * and Page 8 alone on the left (back cover).
 */
function buildBookSpreads(pages) {
  if (!pages.length) return [];
  const spreads = [];
  // Spread 0: Front cover on right
  spreads.push({
    left: null,
    right: pages[0],
    pages: [pages[0].page_number],
  });

  // Middle pairs
  for (let i = 1; i < pages.length - 1; i += 2) {
    const left = pages[i];
    const right = pages[i + 1] || null;
    const nums = right ? [left.page_number, right.page_number] : [left.page_number];
    spreads.push({ left, right, pages: nums });
  }

  // Last page alone on left if even total pages
  if (pages.length > 1 && pages.length % 2 === 0) {
    const lastPage = pages[pages.length - 1];
    spreads.push({
      left: lastPage,
      right: null,
      pages: [lastPage.page_number],
    });
  }

  return spreads;
}

export default function ComicReader({ comic, pages = [], isLoading = false }) {
  const containerRef = useRef(null);
  const bookWrapperRef = useRef(null);

  // Default mode: Book on desktop (>= 768px), Vertical Scroll on mobile (< 768px)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768
  );
  const [viewMode, setViewMode] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? 'book' : 'scroll'
  );
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [activeScrollPage, setActiveScrollPage] = useState(1);
  const [scrollTargetPage, setScrollTargetPage] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [toolbarVisible, setToolbarVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [singlePageTranslateX, setSinglePageTranslateX] = useState(null);
  const [loadedCount, setLoadedCount] = useState(0);
  const [allImagesReady, setAllImagesReady] = useState(false);

  // Preload all page images for the current chapter before showing the reader
  useEffect(() => {
    if (!pages || pages.length === 0) {
      setLoadedCount(0);
      setAllImagesReady(true);
      return;
    }

    let cancelled = false;
    let completed = 0;
    const total = pages.length;

    setLoadedCount(0);
    setAllImagesReady(false);

    const markOneDone = () => {
      if (cancelled) return;
      completed += 1;
      setLoadedCount(completed);
      if (completed >= total) {
        setAllImagesReady(true);
      }
    };

    const safetyTimer = setTimeout(() => {
      if (!cancelled) {
        setAllImagesReady(true);
      }
    }, 15000);

    pages.forEach((page) => {
      if (!page?.image_url) {
        markOneDone();
        return;
      }

      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        if (typeof img.decode === 'function') {
          img.decode()
            .catch(() => {})
            .finally(() => {
              markOneDone();
            });
        } else {
          markOneDone();
        }
      };
      img.onerror = () => {
        markOneDone();
      };
      img.src = page.image_url;
    });

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
    };
  }, [pages]);

  const spreads = useMemo(() => buildBookSpreads(pages), [pages]);
  const currentSpread = spreads[spreadIndex] || spreads[0];

  // Auto-adapt default mode when crossing 768px breakpoint
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleChange = (e) => {
      setIsDesktop(e.matches);
      setViewMode(e.matches ? 'book' : 'scroll');
      setToolbarVisible(true);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const goPrev = useCallback(() => {
    if (viewMode === 'book') {
      setSpreadIndex((prev) => Math.max(0, prev - 1));
    } else {
      const target = Math.max(1, activeScrollPage - 1);
      setActiveScrollPage(target);
      setScrollTargetPage(target);
    }
  }, [viewMode, activeScrollPage]);

  const goNext = useCallback(() => {
    if (viewMode === 'book') {
      setSpreadIndex((prev) => Math.min(spreads.length - 1, prev + 1));
    } else {
      const target = Math.min(pages.length, activeScrollPage + 1);
      setActiveScrollPage(target);
      setScrollTargetPage(target);
    }
  }, [viewMode, spreads.length, pages.length, activeScrollPage]);

  // Keyboard arrow navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goPrev, goNext]);

  const handleToggleMode = () => {
    if (viewMode === 'book') {
      const firstVisible = currentSpread?.pages[0] || 1;
      setActiveScrollPage(firstVisible);
      setViewMode('scroll');
      setScrollTargetPage(firstVisible);
    } else {
      const targetSpreadIdx = spreads.findIndex((s) => s.pages.includes(activeScrollPage));
      setSpreadIndex(targetSpreadIdx >= 0 ? targetSpreadIdx : 0);
      setViewMode('book');
    }
    setToolbarVisible(true);
  };

  const handleChapterChange = (e) => {
    const startPage = Number(e.target.value);
    if (viewMode === 'book') {
      const targetIdx = spreads.findIndex((s) => s.pages.includes(startPage));
      if (targetIdx >= 0) setSpreadIndex(targetIdx);
    } else {
      setActiveScrollPage(startPage);
      setScrollTargetPage(startPage);
    }
  };

  const handleSliderChange = (e) => {
    const val = Number(e.target.value);
    if (viewMode === 'book') {
      setSpreadIndex(val);
    } else {
      setActiveScrollPage(val);
      setScrollTargetPage(val);
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser
    }
  };

  // Current active chapter
  const chapters = comic?.chapters || [];
  const totalPages = comic?.totalPages || pages.length;
  const currentFirstPage =
    viewMode === 'book' ? currentSpread?.pages[0] || 1 : activeScrollPage;
  const activeChapter =
    [...chapters].reverse().find((ch) => currentFirstPage >= ch.startPage) ||
    chapters[0];

  // Page indicator text: e.g. "Trang 2–3 / 8"
  const pageIndicatorLabel = useMemo(() => {
    if (viewMode === 'book' && currentSpread) {
      if (currentSpread.pages.length === 2) {
        return `Trang ${currentSpread.pages[0]}–${currentSpread.pages[1]} / ${totalPages}`;
      }
      return `Trang ${currentSpread.pages[0]} / ${totalPages}`;
    }
    return `Trang ${activeScrollPage} / ${totalPages}`;
  }, [viewMode, currentSpread, activeScrollPage, totalPages]);

  const sliderMax = viewMode === 'book' ? spreads.length - 1 : pages.length;
  const sliderMin = viewMode === 'book' ? 0 : 1;
  const sliderValue = viewMode === 'book' ? spreadIndex : activeScrollPage;
  const sliderPercent =
    sliderMax === sliderMin
      ? 100
      : ((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100;

  const canGoPrev = viewMode === 'book' ? spreadIndex > 0 : activeScrollPage > 1;
  const canGoNext =
    viewMode === 'book' ? spreadIndex < spreads.length - 1 : activeScrollPage < pages.length;

  const isFirstSingleSpread = Boolean(!currentSpread?.left && currentSpread?.right);
  const isLastSingleSpread = Boolean(currentSpread?.left && !currentSpread?.right);
  const isSingleSpread = isFirstSingleSpread || isLastSingleSpread;

  useLayoutEffect(() => {
    if (viewMode !== 'book' || !isDesktop || !isSingleSpread) {
      setSinglePageTranslateX(null);
      return;
    }

    const wrapper = bookWrapperRef.current;
    if (!wrapper) return;

    const updateOffset = () => {
      const pageImg = wrapper.querySelector('img');
      if (!pageImg) {
        setSinglePageTranslateX(null);
        return;
      }
      const wrapperRect = wrapper.getBoundingClientRect();
      const imgRect = pageImg.getBoundingClientRect();
      if (wrapperRect.width === 0 || imgRect.width === 0) {
        setSinglePageTranslateX(null);
        return;
      }
      // Since translateX shifts both wrapper and child equally,
      // (wrapperCenter - imgCenter) is invariant to current transform/animation state
      // and places the single page's actual center at 50% of the parent container.
      const wrapperCenterX = wrapperRect.left + wrapperRect.width / 2;
      const imgCenterX = imgRect.left + imgRect.width / 2;
      setSinglePageTranslateX(wrapperCenterX - imgCenterX);
    };

    updateOffset();

    const observer = new ResizeObserver(updateOffset);
    observer.observe(wrapper);
    const pageImg = wrapper.querySelector('img');
    if (pageImg) {
      observer.observe(pageImg);
    }

    return () => observer.disconnect();
  }, [viewMode, isDesktop, isSingleSpread, spreadIndex, zoom, pages, allImagesReady]);

  const bookSpreadTranslateClass = isFirstSingleSpread
    ? 'md:[transform:translateX(-25%)]'
    : isLastSingleSpread
      ? 'md:[transform:translateX(25%)]'
      : 'md:[transform:translateX(0)]';

  const bookSpreadTransformStyle =
    isDesktop && viewMode === 'book'
      ? isSingleSpread
        ? singlePageTranslateX !== null
          ? { transform: `translateX(${singlePageTranslateX}px)` }
          : undefined
        : { transform: 'translateX(0px)' }
      : undefined;

  if (isLoading || !comic || !pages.length) {
    return (
      <div className="relative flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-[#FAF8F5] px-4 dark:bg-[#141413]">
        <div className="w-full max-w-[440px] animate-pulse rounded-xl border border-[#EAE6DF] bg-[#EAE6DF] aspect-[3/4] dark:border-[#2E2C29] dark:bg-[#24221F]" />
      </div>
    );
  }

  if (!allImagesReady) {
    const progressPercent = Math.round((loadedCount / pages.length) * 100);
    return (
      <div className="relative flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-[#FAF8F5] px-4 dark:bg-[#141413]">
        <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-2xl border border-[#EAE6DF] bg-white/80 p-6 text-center shadow-sm backdrop-blur-sm dark:border-[#2E2C29] dark:bg-[#1E1D1B]/80">
          <Loader2 className="h-7 w-7 animate-spin text-[#D17A5C]" strokeWidth={2} />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
              Đang tải truyện...
            </p>
            <p className="text-xs font-medium text-[#6E6A63] dark:text-[#A8A39B]">
              {loadedCount} / {pages.length} trang
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE6DF] dark:bg-[#2E2C29]">
            <div
              className="h-full rounded-full bg-[#D17A5C] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-[calc(100vh-4rem)] w-full flex-col overflow-x-hidden bg-[#FAF8F5] dark:bg-[#141413]"
    >
      {/* Reader Canvas */}
      {viewMode === 'book' ? (
        <div className="box-border flex w-full flex-1 flex-col items-center justify-center overflow-x-hidden">
          <div
            ref={bookWrapperRef}
            style={bookSpreadTransformStyle}
            className={`box-border m-0 p-0 flex w-fit max-w-full flex-1 flex-col will-change-transform transition-[transform] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${bookSpreadTranslateClass}`}
          >
            <BookSpreadView
              leftPage={currentSpread?.left}
              rightPage={currentSpread?.right}
              zoom={zoom}
              onToggleToolbar={() => setToolbarVisible((v) => !v)}
            />
          </div>
        </div>
      ) : (
        <VerticalScrollView
          pages={pages}
          zoom={zoom}
          activePage={activeScrollPage}
          onPageVisible={setActiveScrollPage}
          onToggleToolbar={() => setToolbarVisible((v) => !v)}
          scrollTargetPage={scrollTargetPage}
          onScrollComplete={() => setScrollTargetPage(null)}
        />
      )}

      {/* Side Circular Navigation Arrows */}
      <button
        type="button"
        onClick={goPrev}
        disabled={!canGoPrev}
        aria-label="Trang trước"
        className={`fixed left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#EAE6DF] bg-[#FFFFFF]/90 text-[#2D2A26] shadow-sm backdrop-blur-sm transition-all hover:border-[#D17A5C]/50 hover:text-[#D17A5C] disabled:pointer-events-none disabled:opacity-30 md:flex dark:border-[#2E2C29] dark:bg-[#1E1D1B]/90 dark:text-[#F2EFE9] ${
          toolbarVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={1.8} />
      </button>

      <button
        type="button"
        onClick={goNext}
        disabled={!canGoNext}
        aria-label="Trang sau"
        className={`fixed right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#EAE6DF] bg-[#FFFFFF]/90 text-[#2D2A26] shadow-sm backdrop-blur-sm transition-all hover:border-[#D17A5C]/50 hover:text-[#D17A5C] disabled:pointer-events-none disabled:opacity-30 md:flex dark:border-[#2E2C29] dark:bg-[#1E1D1B]/90 dark:text-[#F2EFE9] ${
          toolbarVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <ChevronRight className="h-5 w-5" strokeWidth={1.8} />
      </button>

      {/* Floating Bottom Toolbar */}
      <div
        className={`fixed bottom-4 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 transition-all duration-200 ${
          toolbarVisible
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAE6DF] bg-white/90 px-3 py-2.5 shadow-lg backdrop-blur-md sm:flex-nowrap sm:gap-3 sm:px-4 dark:border-[#2E2C29] dark:bg-[#1E1D1B]/90">
          {/* Left Group: Mode Toggle + Chapter Dropdown */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMode}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D17A5C]/12 px-2.5 py-1.5 text-xs font-semibold text-[#D17A5C] transition-colors hover:bg-[#D17A5C]/20 dark:bg-[#D17A5C]/20 dark:text-[#E28F72]"
              title="Chuyển chế độ đọc"
            >
              {viewMode === 'book' ? (
                <>
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Chế độ Sách</span>
                </>
              ) : (
                <>
                  <Rows3 className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Cuộn dọc</span>
                </>
              )}
            </button>

            <div className="relative">
              <select
                value={activeChapter?.startPage || 1}
                onChange={handleChapterChange}
                aria-label="Chọn chương"
                className="appearance-none rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#2D2A26] outline-none transition-colors focus:border-[#D17A5C] dark:border-[#2E2C29] dark:bg-[#141413] dark:text-[#F2EFE9]"
              >
                {comic.chapters.map((ch) => (
                  <option key={ch.id} value={ch.startPage}>
                    {ch.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6A63] dark:text-[#A8A39B]"
                strokeWidth={2}
              />
            </div>
          </div>

          {/* Center Group: Progress Slider + Page Indicator */}
          <div className="order-last flex w-full flex-col gap-1 sm:order-none sm:flex-1 sm:px-2">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6E6A63] dark:text-[#A8A39B]">
              <span>{pageIndicatorLabel}</span>
              <span className="text-[#7C9488]">{Math.round(sliderPercent)}%</span>
            </div>
            <input
              type="range"
              min={sliderMin}
              max={sliderMax}
              step={1}
              value={sliderValue}
              onChange={handleSliderChange}
              aria-label="Thanh tiến trình đọc truyện"
              className="reader-slider w-full"
              style={{
                background: `linear-gradient(to right, #D17A5C 0%, #D17A5C ${sliderPercent}%, #EAE6DF ${sliderPercent}%, #EAE6DF 100%)`,
                borderRadius: '9999px',
                height: '5px',
              }}
            />
          </div>

          {/* Right Group: Zoom Controls & Fullscreen */}
          <div className="flex items-center gap-1">
            <div className="flex items-center rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-0.5 dark:border-[#2E2C29] dark:bg-[#141413]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(70, z - 10))}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6E6A63] transition-colors hover:bg-[#FFFFFF] hover:text-[#2D2A26] dark:text-[#A8A39B] dark:hover:bg-[#1E1D1B] dark:hover:text-[#F2EFE9]"
                aria-label="Thu nhỏ"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="min-w-[42px] px-1 text-center text-xs font-medium text-[#2D2A26] dark:text-[#F2EFE9]"
                title="Đặt lại 100%"
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(140, z + 10))}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6E6A63] transition-colors hover:bg-[#FFFFFF] hover:text-[#2D2A26] dark:text-[#A8A39B] dark:hover:bg-[#1E1D1B] dark:hover:text-[#F2EFE9]"
                aria-label="Phóng to"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] text-[#6E6A63] transition-colors hover:bg-[#FFFFFF] hover:text-[#2D2A26] dark:border-[#2E2C29] dark:bg-[#141413] dark:text-[#A8A39B] dark:hover:bg-[#1E1D1B] dark:hover:text-[#F2EFE9]"
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" strokeWidth={2} />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={2} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
