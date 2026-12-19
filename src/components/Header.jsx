import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, Home, Moon, Sparkles, Sun } from 'lucide-react';

const TABS = [
  { id: 'home', label: 'Trang chủ', icon: Home },
  { id: 'reader', label: 'Đọc truyện', icon: BookOpen },
  { id: 'ai-process', label: 'Quá trình làm AI', icon: Sparkles },
];

export default function Header({ activeTab, onTabChange, darkMode, onToggleDarkMode }) {
  const navRef = useRef(null);
  const tabRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const updatePill = useCallback(() => {
    const activeEl = tabRefs.current[activeTab];
    if (!activeEl) return;
    setPillStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    updatePill();

    const navEl = navRef.current;
    let observer;
    if (navEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updatePill);
      observer.observe(navEl);
    }
    window.addEventListener('resize', updatePill);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', updatePill);
    };
  }, [updatePill]);

  return (
    <header className="sticky top-0 z-40 h-16 w-full max-w-full overflow-x-hidden border-b border-[#EAE6DF] bg-[#FFFFFF]/90 shadow-sm backdrop-blur-md transition-colors duration-200 dark:border-[#2E2C29] dark:bg-[#1E1D1B]/90">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-1.5 px-3 sm:gap-2 sm:px-6">
        {/* Left: Compact Logo */}
        <button
          type="button"
          onClick={() => onTabChange('home')}
          className="flex shrink-0 items-center gap-2 rounded-xl p-1 text-left transition-opacity hover:opacity-80 sm:px-1.5"
          aria-label="Về trang chủ ComicsAI"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D17A5C]/12 text-[#D17A5C] dark:bg-[#D17A5C]/20">
            <BookOpen className="h-4 w-4" strokeWidth={2} />
          </span>
          <span className="hidden text-sm font-semibold tracking-tight text-[#2D2A26] sm:inline dark:text-[#F2EFE9]">
            ComicsAI
          </span>
        </button>

        {/* Center: 3 Navigation Tabs */}
        <nav
          ref={navRef}
          aria-label="Điều hướng chính"
          className="relative flex min-w-0 items-center gap-1 rounded-2xl border border-[#EAE6DF]/80 bg-[#FAF8F5] p-1 sm:gap-2 dark:border-[#2E2C29] dark:bg-[#141413]"
        >
          <span
            aria-hidden="true"
            className="header-tab-pill pointer-events-none absolute top-1 bottom-1 rounded-xl bg-[#FFFFFF] shadow-xs transition-all duration-300 ease-out dark:bg-[#1E1D1B]"
            style={{
              left: `${pillStyle.left}px`,
              width: `${pillStyle.width}px`,
              opacity: pillStyle.ready ? 1 : 0,
            }}
          />
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-medium transition-all duration-300 ease-out sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? 'text-[#D17A5C] dark:text-[#E28F72]'
                    : 'text-[#6E6A63] hover:text-[#2D2A26] dark:text-[#A8A39B] dark:hover:text-[#F2EFE9]'
                }`}
              >
                <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block sm:h-4 sm:w-4" strokeWidth={1.9} />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Dark Mode Toggle */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] text-[#6E6A63] transition-colors hover:bg-[#FAF8F5] hover:text-[#2D2A26] dark:border-[#2E2C29] dark:bg-[#1E1D1B] dark:text-[#A8A39B] dark:hover:bg-[#2A2825] dark:hover:text-[#F2EFE9]"
          aria-label={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          title={darkMode ? 'Chế độ sáng' : 'Chế độ tối'}
        >
          {darkMode ? <Sun className="h-4 w-4" strokeWidth={1.9} /> : <Moon className="h-4 w-4" strokeWidth={1.9} />}
        </button>
      </div>
    </header>
  );
}
