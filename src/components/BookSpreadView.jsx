import { useEffect, useRef, useState } from 'react';
import SmartImage from './SmartImage';

const FLIP_DURATION_MS = 550;
const BLOCKED_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

function getPageOrder(page) {
  if (!page) return null;
  if (typeof page.page_number === 'number') return page.page_number;
  if (typeof page.number === 'number') return page.number;
  if (typeof page.id === 'number') return page.id;
  const match = String(page.alt || page.id || page.image_url || '').match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

function getSpreadOrder(spread) {
  if (spread.leftPage) {
    const leftNum = getPageOrder(spread.leftPage);
    if (leftNum !== null) return leftNum;
  }
  if (spread.rightPage) {
    const rightNum = getPageOrder(spread.rightPage);
    if (rightNum !== null) return rightNum;
  }
  return null;
}

function getFlipDirection(fromSpread, toSpread) {
  const fromOrder = getSpreadOrder(fromSpread);
  const toOrder = getSpreadOrder(toSpread);
  if (fromOrder !== null && toOrder !== null && fromOrder !== toOrder) {
    return toOrder > fromOrder ? 'next' : 'prev';
  }
  if (!fromSpread.leftPage && toSpread.leftPage) return 'next';
  if (fromSpread.leftPage && !toSpread.leftPage) return 'prev';
  if (fromSpread.rightPage && !toSpread.rightPage) return 'next';
  if (!fromSpread.rightPage && toSpread.rightPage) return 'prev';
  return 'next';
}

function isSameSpread(a, b) {
  return (
    a.leftPage?.image_url === b.leftPage?.image_url &&
    a.rightPage?.image_url === b.rightPage?.image_url
  );
}

function PageCard({ page, side, hasOpposite }) {
  if (!page) {
    return (
      <div
        className="h-[min(calc(100vh-160px),780px)] aspect-[9/16] max-w-full"
        aria-hidden="true"
      />
    );
  }

  const isLeft = side === 'left';
  const roundedClass = isLeft
    ? 'rounded-l-xl border-r-0'
    : hasOpposite
      ? 'rounded-r-xl border-l-0'
      : 'rounded-xl';

  return (
    <div
      className={`relative h-[min(calc(100vh-160px),780px)] aspect-[9/16] max-w-full overflow-hidden border border-[#EAE6DF] bg-white shadow-[0_14px_34px_-12px_rgba(45,42,38,0.18)] dark:border-[#2E2C29] ${roundedClass}`}
    >
      <SmartImage
        src={page.image_url}
        alt={page.alt}
        className="h-full w-full select-none object-contain object-center"
        draggable={false}
      />
      {/* Realistic inner spine shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 ${
          isLeft
            ? 'right-0 w-10 bg-gradient-to-l'
            : `left-0 bg-gradient-to-r ${hasOpposite ? 'w-10' : 'w-4'}`
        } from-[#2D2A26]/12 via-[#2D2A26]/4 to-transparent`}
      />
    </div>
  );
}

export default function BookSpreadView({ leftPage, rightPage, zoom, onToggleToolbar }) {
  const scale = zoom / 100;
  const [settledSpread, setSettledSpread] = useState({ leftPage, rightPage });
  const [flipState, setFlipState] = useState(null);
  const currentTargetRef = useRef({ leftPage, rightPage });
  const flipKeyRef = useRef(0);

  const isFlipping = Boolean(flipState);

  useEffect(() => {
    const nextSpread = { leftPage, rightPage };
    const prevSpread = currentTargetRef.current;

    if (isSameSpread(prevSpread, nextSpread)) {
      return;
    }

    currentTargetRef.current = nextSpread;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setFlipState(null);
      setSettledSpread(nextSpread);
      return;
    }

    const direction = getFlipDirection(prevSpread, nextSpread);
    flipKeyRef.current += 1;
    setFlipState({
      from: prevSpread,
      to: nextSpread,
      direction,
      key: flipKeyRef.current,
    });

    const timer = window.setTimeout(() => {
      setSettledSpread(nextSpread);
      setFlipState(null);
    }, FLIP_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [leftPage, rightPage]);

  useEffect(() => {
    if (!isFlipping) return;

    const handleKeyDown = (e) => {
      if (BLOCKED_KEYS.has(e.key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [isFlipping]);

  const handleContainerClick = (e) => {
    if (isFlipping) {
      e.stopPropagation();
      return;
    }
    onToggleToolbar?.(e);
  };

  const baseLeftPage = flipState
    ? flipState.direction === 'next'
      ? flipState.from.leftPage
      : flipState.to.leftPage
    : settledSpread.leftPage;

  const baseRightPage = flipState
    ? flipState.direction === 'next'
      ? flipState.to.rightPage
      : flipState.from.rightPage
    : settledSpread.rightPage;

  const baseLeftHasOpposite = flipState
    ? flipState.direction === 'next'
      ? Boolean(flipState.from.rightPage)
      : Boolean(flipState.to.rightPage)
    : Boolean(settledSpread.rightPage);

  const baseRightHasOpposite = flipState
    ? flipState.direction === 'next'
      ? Boolean(flipState.to.leftPage)
      : Boolean(flipState.from.leftPage)
    : Boolean(settledSpread.leftPage);

  return (
    <div
      onClick={handleContainerClick}
      className="flex w-full flex-1 items-center justify-center overflow-auto px-4 py-6 sm:px-14"
    >
      <div
        className="transition-transform duration-200 ease-out origin-center"
        style={{ transform: `scale(${scale})` }}
      >
        {/* Open Book Spread Container */}
        <div className="book-perspective grid w-full max-w-[920px] grid-cols-2 items-stretch">
          {/* Left Page Slot */}
          <div
            className={`relative flex justify-end ${
              flipState?.direction === 'prev' ? 'z-20' : 'z-10'
            }`}
          >
            <div className="relative w-fit max-w-full">
              <PageCard
                page={baseLeftPage}
                side="left"
                hasOpposite={baseLeftHasOpposite}
              />

              {flipState?.direction === 'prev' && baseLeftPage && (
                <div
                  aria-hidden="true"
                  className="animate-page-underlay-shadow pointer-events-none absolute inset-y-0 right-0 w-16 rounded-r-none bg-gradient-to-l from-[#2D2A26]/25 via-[#2D2A26]/8 to-transparent"
                />
              )}

              {flipState?.direction === 'prev' && (
                <div
                  key={`flip-prev-${flipState.key}`}
                  className="book-preserve-3d animate-page-flip-prev pointer-events-none absolute inset-0 origin-right"
                >
                  {/* Front face: previous left page */}
                  <div className="book-backface-hidden absolute inset-0">
                    <PageCard
                      page={flipState.from.leftPage}
                      side="left"
                      hasOpposite={Boolean(flipState.from.rightPage)}
                    />
                    <div
                      aria-hidden="true"
                      className="animate-page-shadow-peak pointer-events-none absolute inset-0 rounded-l-xl bg-gradient-to-l from-[#2D2A26]/30 via-[#2D2A26]/10 to-transparent"
                    />
                  </div>

                  {/* Back face: incoming right page */}
                  <div
                    className="book-backface-hidden absolute inset-0"
                    style={{ transform: 'rotateY(180deg)' }}
                  >
                    <PageCard
                      page={flipState.to.rightPage}
                      side="right"
                      hasOpposite={Boolean(flipState.to.leftPage)}
                    />
                    <div
                      aria-hidden="true"
                      className="animate-page-shadow-peak pointer-events-none absolute inset-0 rounded-r-xl bg-gradient-to-r from-[#2D2A26]/30 via-[#2D2A26]/10 to-transparent"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Page Slot */}
          <div
            className={`relative flex justify-start ${
              flipState?.direction === 'next' ? 'z-20' : 'z-10'
            }`}
          >
            <div className="relative w-fit max-w-full">
              <PageCard
                page={baseRightPage}
                side="right"
                hasOpposite={baseRightHasOpposite}
              />

              {flipState?.direction === 'next' && baseRightPage && (
                <div
                  aria-hidden="true"
                  className="animate-page-underlay-shadow pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#2D2A26]/25 via-[#2D2A26]/8 to-transparent"
                />
              )}

              {flipState?.direction === 'next' && (
                <div
                  key={`flip-next-${flipState.key}`}
                  className="book-preserve-3d animate-page-flip-next pointer-events-none absolute inset-0 origin-left"
                >
                  {/* Front face: previous right page */}
                  <div className="book-backface-hidden absolute inset-0">
                    <PageCard
                      page={flipState.from.rightPage}
                      side="right"
                      hasOpposite={Boolean(flipState.from.leftPage)}
                    />
                    <div
                      aria-hidden="true"
                      className="animate-page-shadow-peak pointer-events-none absolute inset-0 rounded-r-xl bg-gradient-to-r from-[#2D2A26]/30 via-[#2D2A26]/10 to-transparent"
                    />
                  </div>

                  {/* Back face: incoming left page */}
                  <div
                    className="book-backface-hidden absolute inset-0"
                    style={{ transform: 'rotateY(180deg)' }}
                  >
                    <PageCard
                      page={flipState.to.leftPage}
                      side="left"
                      hasOpposite={Boolean(flipState.to.rightPage)}
                    />
                    <div
                      aria-hidden="true"
                      className="animate-page-shadow-peak pointer-events-none absolute inset-0 rounded-l-xl bg-gradient-to-l from-[#2D2A26]/30 via-[#2D2A26]/10 to-transparent"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
