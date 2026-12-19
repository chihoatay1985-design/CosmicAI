import { ArrowRight, BookOpen, Clock, Sparkles } from 'lucide-react';
import SmartImage from './SmartImage';

export default function HomePage({ comic, isLoading = false, onStartReading, onViewAiProcess }) {
  if (isLoading || !comic) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        <section className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-12">
          <div className="flex justify-center md:col-span-5">
            <div className="w-full max-w-[300px] sm:max-w-[340px]">
              <div className="aspect-[9/16] max-h-[70vh] w-full animate-pulse rounded-2xl border border-[#EAE6DF] bg-[#EAE6DF] dark:border-[#2E2C29] dark:bg-[#24221F]" />
            </div>
          </div>

          <div className="flex flex-col items-start md:col-span-7">
            <div className="h-6 w-36 animate-pulse rounded-full bg-[#EAE6DF] dark:bg-[#24221F]" />
            <div className="mt-4 h-10 w-3/4 animate-pulse rounded-xl bg-[#EAE6DF] dark:bg-[#24221F]" />
            <div className="mt-3 h-4 w-40 animate-pulse rounded-lg bg-[#EAE6DF] dark:bg-[#24221F]" />
            <div className="mt-5 h-4 w-full max-w-xl animate-pulse rounded-lg bg-[#EAE6DF] dark:bg-[#24221F]" />
            <div className="mt-2 h-4 w-5/6 max-w-xl animate-pulse rounded-lg bg-[#EAE6DF] dark:bg-[#24221F]" />
            <div className="mt-7 flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <div className="h-11 w-36 animate-pulse rounded-xl bg-[#EAE6DF] dark:bg-[#24221F]" />
              <div className="h-11 w-44 animate-pulse rounded-xl bg-[#EAE6DF] dark:bg-[#24221F]" />
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero Showcase: 2 balanced columns */}
      <section className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-12">
        {/* Left Column: Book Cover */}
        <div className="flex justify-center md:col-span-5">
          <div className="group relative w-full max-w-[300px] sm:max-w-[340px]">
            <div className="aspect-[9/16] max-h-[70vh] w-full overflow-hidden rounded-2xl border border-[#EAE6DF] bg-white shadow-xl transition-transform duration-300 group-hover:-translate-y-1 dark:border-[#2E2C29] dark:bg-zinc-900">
              <SmartImage
                src={comic.coverUrl}
                alt={`Bìa truyện ${comic.title}`}
                className="h-full w-full object-contain object-center"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Info & Actions */}
        <div className="flex flex-col items-start md:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C9488]/30 bg-[#7C9488]/10 px-3 py-1 text-xs font-medium text-[#5A7266] dark:border-[#7C9488]/35 dark:bg-[#7C9488]/15 dark:text-[#9DB5A9]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7C9488]" />
            {comic.tag}
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#2D2A26] sm:text-4xl lg:text-[42px] lg:leading-[1.15] dark:text-[#F2EFE9]">
            {comic.title}
          </h1>

          <p className="mt-2 text-sm font-medium text-[#6E6A63] dark:text-[#A8A39B]">
            Tác giả: {comic.author}
          </p>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#6E6A63] dark:text-[#A8A39B]">
            {comic.description}
          </p>

          {/* Action Buttons */}
          <div className="mt-7 flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <button
              type="button"
              onClick={onStartReading}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#D17A5C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#BF6A4D] active:scale-[0.99] sm:flex-initial"
            >
              <BookOpen className="h-4 w-4" strokeWidth={2} />
              <span>Đọc ngay</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={onViewAiProcess}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#2D2A26] shadow-xs transition-all duration-200 hover:border-[#D17A5C]/40 hover:bg-[#FAF8F5] sm:flex-initial dark:border-[#2E2C29] dark:bg-[#1E1D1B] dark:text-[#F2EFE9] dark:hover:border-[#D17A5C]/40 dark:hover:bg-[#262422]"
            >
              <Sparkles className="h-4 w-4 text-[#D17A5C]" strokeWidth={1.9} />
              <span>Xem quá trình làm AI</span>
            </button>
          </div>
        </div>
      </section>

      {/* Subtle Upcoming Episode Notice */}
      <section className="mt-10 sm:mt-14">
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#DCD6CC] bg-[#FFFFFF]/60 px-5 py-4 text-center text-sm text-[#6E6A63] dark:border-[#2E2C29] dark:bg-[#1E1D1B]/50 dark:text-[#A8A39B]">
          <Clock className="h-4 w-4 shrink-0 text-[#7C9488]" strokeWidth={1.9} />
          <span>{comic.nextEpisodeNote}</span>
        </div>
      </section>
    </main>
  );
}
