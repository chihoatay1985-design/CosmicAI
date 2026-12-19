import { useEffect, useRef } from 'react';
import SmartImage from './SmartImage';

export default function VerticalScrollView({
  pages,
  zoom,
  activePage,
  onPageVisible,
  onToggleToolbar,
  scrollTargetPage,
  onScrollComplete,
}) {
  const pageRefs = useRef({});
  const isProgrammaticScroll = useRef(false);

  // Observe which page is most visible in viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScroll.current) return;
        let bestEntry = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const pageNum = Number(bestEntry.target.dataset.page);
          if (pageNum && pageNum !== activePage) {
            onPageVisible(pageNum);
          }
        }
      },
      { threshold: [0.35, 0.6, 0.85] }
    );

    Object.values(pageRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pages, activePage, onPageVisible]);

  // Smooth scroll when user jumps via slider or chapter dropdown
  useEffect(() => {
    if (!scrollTargetPage) return;
    const targetEl = pageRefs.current[scrollTargetPage];
    if (targetEl) {
      isProgrammaticScroll.current = true;
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const timer = setTimeout(() => {
        isProgrammaticScroll.current = false;
        onScrollComplete?.();
      }, 550);
      return () => clearTimeout(timer);
    }
  }, [scrollTargetPage, onScrollComplete]);

  const widthPercent = Math.min(100, Math.max(60, zoom));

  return (
    <div
      onClick={onToggleToolbar}
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center gap-3 px-2 py-4 pb-28 sm:gap-5 sm:px-4 sm:py-6 sm:pb-32"
    >
      {pages.map((page) => (
        <div
          key={page.page_number}
          ref={(el) => {
            pageRefs.current[page.page_number] = el;
          }}
          data-page={page.page_number}
          style={{ width: `${widthPercent}%` }}
          className="scroll-mt-20 overflow-hidden rounded-xl border border-[#EAE6DF] bg-white shadow-sm transition-[width] duration-200 dark:border-[#2E2C29]"
        >
          <SmartImage
            src={page.image_url}
            alt={page.alt}
            className="aspect-[9/16] h-full w-full select-none object-contain object-center"
            loading="lazy"
            draggable={false}
          />
        </div>
      ))}
    </div>
  );
}
