import {
  ArrowRight,
  Code2,
  Image as ImageIcon,
  Layers,
  MessageSquareText,
  Quote,
  Sparkles,
  UserCheck,
} from 'lucide-react';

const TOOL_ICONS = {
  script: MessageSquareText,
  art: ImageIcon,
  post: Sparkles,
  web: Code2,
};

export default function AiProcessPage({ data }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      {/* Page Heading */}
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D17A5C]/25 bg-[#D17A5C]/10 px-3 py-1 text-xs font-medium text-[#D17A5C] dark:text-[#E28F72]">
          <Layers className="h-3.5 w-3.5" strokeWidth={2} />
          Hậu trường sáng tác
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#2D2A26] sm:text-3xl dark:text-[#F2EFE9]">
          {data.heading}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6E6A63] sm:text-base dark:text-[#A8A39B]">
          {data.subheading}
        </p>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 1. AI Tools Used (Full width card with 4 compact sub-cards) */}
        <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 lg:col-span-12 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
            Công cụ AI đã sử dụng
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.tools.map((tool) => {
              const Icon = TOOL_ICONS[tool.id] || Sparkles;
              const isTerracotta = tool.accent === 'terracotta';
              return (
                <div
                  key={tool.id}
                  className="flex flex-col rounded-xl border border-[#EAE6DF] bg-[#FAF8F5]/70 p-4 transition-colors hover:border-[#D17A5C]/35 dark:border-[#2E2C29] dark:bg-[#141413]/70"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isTerracotta
                          ? 'bg-[#D17A5C]/12 text-[#D17A5C] dark:bg-[#D17A5C]/20 dark:text-[#E28F72]'
                          : 'bg-[#7C9488]/14 text-[#5E786B] dark:bg-[#7C9488]/20 dark:text-[#9DB5A9]'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.9} />
                    </span>
                    <span className="text-xs font-medium text-[#6E6A63] dark:text-[#A8A39B]">
                      {tool.role}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6E6A63] dark:text-[#A8A39B]">
                    {tool.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. 4-Step Horizontal Workflow Timeline */}
        <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 lg:col-span-12 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
            Quy trình thực hiện
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.workflowSteps.map((item, idx) => (
              <div key={item.step} className="relative flex flex-col">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D17A5C]/14 text-xs font-bold text-[#D17A5C] dark:bg-[#D17A5C]/20 dark:text-[#E28F72]">
                    {item.step}
                  </span>
                  <h3 className="text-sm font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
                    {item.title}
                  </h3>
                  {idx < data.workflowSteps.length - 1 && (
                    <ArrowRight
                      className="ml-auto hidden h-4 w-4 text-[#CFC8BE] lg:block dark:text-[#3A3733]"
                      strokeWidth={1.8}
                    />
                  )}
                </div>
                <p className="mt-2.5 pl-11 text-xs leading-relaxed text-[#6E6A63] dark:text-[#A8A39B]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Before / After Comparison + Prompt Quote */}
        <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 lg:col-span-8 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
            {data.beforeAfter.title}
          </h2>

          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
            {/* Before */}
            <div className="flex flex-col">
              <div className="overflow-hidden rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] dark:border-[#2E2C29] dark:bg-[#141413]">
                <img
                  src={data.beforeAfter.beforeImageUrl}
                  alt={data.beforeAfter.beforeLabel}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <span className="mt-2 text-center text-xs font-medium text-[#6E6A63] dark:text-[#A8A39B]">
                {data.beforeAfter.beforeLabel}
              </span>
            </div>

            {/* Center Arrow */}
            <div className="flex justify-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EAE6DF] bg-[#FAF8F5] text-[#D17A5C] dark:border-[#2E2C29] dark:bg-[#141413]">
                <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" strokeWidth={2} />
              </span>
            </div>

            {/* After */}
            <div className="flex flex-col">
              <div className="overflow-hidden rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] dark:border-[#2E2C29] dark:bg-[#141413]">
                <img
                  src={data.beforeAfter.afterImageUrl}
                  alt={data.beforeAfter.afterLabel}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <span className="mt-2 text-center text-xs font-medium text-[#2D2A26] dark:text-[#F2EFE9]">
                {data.beforeAfter.afterLabel}
              </span>
            </div>
          </div>

          {/* Prompt Quote Box */}
          <div className="mt-5 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 dark:border-[#2E2C29] dark:bg-[#141413]">
            <div className="flex items-start gap-2.5">
              <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#7C9488]" strokeWidth={2} />
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#7C9488]">
                  Prompt mẫu
                </span>
                <p className="mt-1 text-xs italic leading-relaxed text-[#6E6A63] dark:text-[#A8A39B]">
                  {data.beforeAfter.promptQuote}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Human-in-the-loop Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 lg:col-span-4 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C9488]/14 text-[#5E786B] dark:bg-[#7C9488]/20 dark:text-[#9DB5A9]">
                <UserCheck className="h-4 w-4" strokeWidth={2} />
              </span>
              <h2 className="text-base font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
                {data.humanInTheLoop.title}
              </h2>
            </div>

            <ul className="mt-4 space-y-3">
              {data.humanInTheLoop.points.map((point, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-[#6E6A63] sm:text-[13px] dark:text-[#A8A39B]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D17A5C]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 rounded-xl border border-dashed border-[#DCD6CC] bg-[#FAF8F5]/70 px-3.5 py-2.5 text-xs text-[#6E6A63] dark:border-[#2E2C29] dark:bg-[#141413]/70 dark:text-[#A8A39B]">
            AI hỗ trợ tăng tốc tạo hình, nhưng nhịp cảm xúc và lời thoại vẫn do tác giả trực tiếp biên tập.
          </div>
        </section>
      </div>
    </main>
  );
}
