import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  Image as ImageIcon,
  Layers,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { DEFAULT_PROCESS_STEPS, fetchProcessSteps } from '../lib/supabase';

const AI_TOOLS = [
  {
    id: 'gemini',
    name: 'Gemini',
    shortRole: 'Lên ý tưởng và cốt truyện.',
    detail:
      'Phân tích chủ đề học thuật, phác thảo tuyến nhân vật, xây dựng xung đột kịch bản và chia nhịp thoại mạch lạc cho từng trang truyện.',
    icon: MessageSquareText,
  },
  {
    id: 'notebooklm',
    name: 'Gemini NotebookLM',
    shortRole: 'Vẽ truyện tranh.',
    detail:
      'Chuyển hóa kịch bản thành khung tranh minh họa nhất quán, thể hiện biểu cảm nhân vật và bố cục dẫn mắt trực quan.',
    icon: ImageIcon,
  },
  {
    id: 'antigravity',
    name: 'Gemini + Antigravity',
    shortRole: 'Thiết kế web.',
    detail:
      'Lên kiến trúc giao diện, triển khai mã nguồn trang đọc truyện, tối ưu Dark Mode, responsive và tích hợp hệ thống quản trị.',
    icon: Code2,
  },
];

const WEB_ROLES = [
  {
    id: 'brain',
    title: 'Bộ não (AI)',
    description: 'Phân tích, lên kiến trúc, viết prompt chuẩn.',
    icon: Cpu,
  },
  {
    id: 'hands',
    title: 'Tay chân & Mắt (Antigravity)',
    description: 'Đọc và sửa code trực tiếp theo phạm vi giao.',
    icon: Wrench,
  },
  {
    id: 'controller',
    title: 'Người kiểm soát (Bạn)',
    description: 'Ra quyết định, kiểm thử thực tế, chốt giao diện & triển khai.',
    icon: ShieldCheck,
  },
];

const QUIZ_QUESTIONS = [
  {
    id: 1,
    question:
      'Đâu là rủi ro nghiêm trọng nhất về mặt năng lực và học thuật khi người học ỷ lại, sao chép nguyên văn sản phẩm từ AI mà không kiểm chứng?',
    options: [
      {
        key: 'A',
        text: 'Mất quyền tự chủ tư duy, dễ gặp thông tin sai lệch (ảo giác AI)/đạo văn và "trống rỗng" khi phải tự làm bài độc lập',
      },
      {
        key: 'B',
        text: 'Bị giới hạn thời gian sử dụng công cụ và không thể mở lại tệp đã lưu',
      },
      {
        key: 'C',
        text: 'Phải tốn thêm nhiều thời gian để chỉnh sửa định dạng và căn lề văn bản',
      },
      {
        key: 'D',
        text: 'Không thể trao đổi hoặc làm việc nhóm với bạn bè cùng lớp',
      },
    ],
    correct: 'A',
    explanation:
      'Dùng AI làm thay khiến người học bỏ qua khâu hiểu bản chất và đối chiếu nguồn, dẫn đến vấp ngã ngay khi bước vào phòng thi không có thiết bị và chịu rủi ro sai lệch, trùng lặp dữ liệu.',
  },
  {
    id: 2,
    question:
      'Khi gặp áp lực thời gian hoặc bài tập khó, quy trình nào dưới đây giúp khắc phục tình trạng phụ thuộc vào AI hiệu quả nhất?',
    options: [
      {
        key: 'A',
        text: 'Yêu cầu AI viết hoàn chỉnh trước, sau đó xóa bớt một vài câu cảm thán rồi nộp',
      },
      {
        key: 'B',
        text: 'Tự lập dàn ý/sơ đồ tư duy trước, chỉ dùng AI để gợi mở góc nhìn hoặc giải thích chỗ kẹt rồi tự diễn đạt lại',
      },
      {
        key: 'C',
        text: 'Chia nhỏ bài tập cho nhiều công cụ AI khác nhau viết rồi ghép lại để tránh trùng lặp',
      },
      {
        key: 'D',
        text: 'Hạn chế tối đa việc tự viết nháp bằng tay để tiết kiệm thời gian xử lý trên máy tính',
      },
    ],
    correct: 'B',
    explanation:
      "Việc đảo ngược thứ tự (tự tư duy trước → nhờ AI hỗ trợ giải thích → tự viết lại bằng ngôn từ của mình) giúp biến AI thành công cụ gỡ rối thay vì 'tác giả chính'.",
  },
  {
    id: 3,
    question:
      'Trước thực tế AI không thể chịu trách nhiệm thay con người khi xảy ra sai sót, hành động nào thể hiện đúng nguyên tắc khắc phục để làm chủ công cụ?',
    options: [
      {
        key: 'A',
        text: 'Ngừng sử dụng hoàn toàn mọi thiết bị công nghệ và công cụ AI trong học tập',
      },
      {
        key: 'B',
        text: 'Chỉ sử dụng AI cho các bài tập về nhà không có điểm số quan trọng',
      },
      {
        key: 'C',
        text: 'Luôn duy trì bước tự kiểm chứng số liệu/lập luận và đánh dấu những ý khó cần đối chiếu trước khi nộp',
      },
      {
        key: 'D',
        text: 'Chờ giáo viên chấm và khoanh lỗi đỏ rồi mới nhờ AI sửa lại cho đúng',
      },
    ],
    correct: 'C',
    explanation:
      "Vì người nộp bài là người chịu trách nhiệm cuối cùng trước chuẩn mực học thuật, việc tự kiểm chứng và đối chiếu các ý khó là chốt chặn bắt buộc để loại bỏ hậu quả của 'ảo giác AI'.",
  },
];

function WebRolesDiagram({ selectedRoleId, onSelectRole }) {
  const activeRole =
    WEB_ROLES.find((role) => role.id === selectedRoleId) || WEB_ROLES[0];

  return (
    <div className="mt-6 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 sm:p-5 dark:border-[#2E2C29] dark:bg-[#141413]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[#D17A5C]" strokeWidth={2} />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#2D2A26] dark:text-[#F2EFE9]">
            Sơ đồ tương tác 3 vai trò
          </h4>
        </div>
        <span className="text-[11px] text-[#6E6A63] dark:text-[#A8A39B]">
          Bấm vào từng vai trò để xem chi tiết
        </span>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {WEB_ROLES.map((role) => {
          const Icon = role.icon;
          const isSelected = role.id === activeRole.id;

          return (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectRole(role.id)}
              aria-pressed={isSelected}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-[#D17A5C] bg-[#D17A5C] text-white shadow-sm'
                  : 'border-[#EAE6DF] bg-[#FFFFFF] text-[#2D2A26] hover:border-[#D17A5C]/60 dark:border-[#2E2C29] dark:bg-[#1E1D1B] dark:text-[#F2EFE9]'
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-[#D17A5C]/12 text-[#D17A5C] dark:bg-[#D17A5C]/20 dark:text-[#E28F72]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="mt-2.5 text-xs font-bold sm:text-sm">
                {role.title}
              </span>
              <span
                className={`mt-1 text-xs leading-relaxed ${
                  isSelected
                    ? 'text-white/90'
                    : 'text-[#6E6A63] dark:text-[#A8A39B]'
                }`}
              >
                {role.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 rounded-lg border border-[#D17A5C]/25 bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#2D2A26] dark:bg-[#1E1D1B] dark:text-[#F2EFE9]">
        <span className="font-semibold text-[#D17A5C] dark:text-[#E28F72]">
          {activeRole.title}:{' '}
        </span>
        <span className="text-[#6E6A63] dark:text-[#A8A39B]">
          {activeRole.description}
        </span>
      </div>
    </div>
  );
}

function StepDetailContent({
  step,
  selectedRoleId,
  onSelectRole,
  onOpenImage,
}) {
  const images = Array.isArray(step.images) ? step.images : [];
  const isWebStep = Number(step.step_number) === 3;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-[#D17A5C]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#D17A5C] dark:bg-[#D17A5C]/20 dark:text-[#E28F72]">
          Mốc {step.step_number}
        </span>
        <h3 className="text-base font-bold text-[#2D2A26] sm:text-lg dark:text-[#F2EFE9]">
          {step.title}
        </h3>
      </div>

      {step.summary && (
        <p className="mt-2 text-sm font-medium text-[#2D2A26]/85 dark:text-[#F2EFE9]/85">
          {step.summary}
        </p>
      )}

      {step.content && (
        <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[#6E6A63] sm:text-sm dark:text-[#A8A39B]">
          {step.content}
        </p>
      )}

      {isWebStep && (
        <WebRolesDiagram
          selectedRoleId={selectedRoleId}
          onSelectRole={onSelectRole}
        />
      )}

      {images.length > 0 && (
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
            Ảnh hậu trường ({images.length})
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {images.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => onOpenImage({ url, title: `${step.title} - Ảnh ${idx + 1}` })}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] text-left focus:outline-none focus:ring-2 focus:ring-[#D17A5C] dark:border-[#2E2C29] dark:bg-[#141413]"
              >
                <img
                  src={url}
                  alt={`${step.title} - Hậu trường ${idx + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/30 group-hover:opacity-100">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#2D2A26] shadow">
                    <ZoomIn className="h-4 w-4" strokeWidth={2} />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AiProcessPage({ onStartReading }) {
  // Section 1: AI Tools
  const [selectedToolId, setSelectedToolId] = useState(AI_TOOLS[0].id);

  // Section 2: Interactive Timeline
  const [steps, setSteps] = useState(DEFAULT_PROCESS_STEPS);
  const [activeStepNum, setActiveStepNum] = useState(
    DEFAULT_PROCESS_STEPS[0]?.step_number ?? 1
  );
  const [mobileOpenStepNum, setMobileOpenStepNum] = useState(
    DEFAULT_PROCESS_STEPS[0]?.step_number ?? 1
  );
  const [selectedRoleId, setSelectedRoleId] = useState(WEB_ROLES[0].id);
  const [lightboxImage, setLightboxImage] = useState(null);

  // Section 3: Mini Quiz
  const [currentQuizIdx, setCurrentQuizIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizFinished, setQuizFinished] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchProcessSteps().then((loadedSteps) => {
      if (cancelled || !Array.isArray(loadedSteps) || loadedSteps.length === 0) {
        return;
      }
      setSteps(loadedSteps);
      setActiveStepNum((prev) =>
        loadedSteps.some((s) => s.step_number === prev)
          ? prev
          : loadedSteps[0].step_number
      );
      setMobileOpenStepNum((prev) =>
        loadedSteps.some((s) => s.step_number === prev)
          ? prev
          : loadedSteps[0].step_number
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!lightboxImage) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxImage]);

  const activeTool =
    AI_TOOLS.find((tool) => tool.id === selectedToolId) || AI_TOOLS[0];
  const activeStep =
    steps.find((step) => step.step_number === activeStepNum) || steps[0];

  const currentQuestion = QUIZ_QUESTIONS[currentQuizIdx];
  const currentSelectedKey = selectedAnswers[currentQuestion.id];
  const isCurrentAnswered = Boolean(currentSelectedKey);
  const isCurrentCorrect = currentSelectedKey === currentQuestion.correct;

  const totalScore = QUIZ_QUESTIONS.reduce((acc, q) => {
    return acc + (selectedAnswers[q.id] === q.correct ? 1 : 0);
  }, 0);

  const progressPercent = quizFinished
    ? 100
    : ((currentQuizIdx + (isCurrentAnswered ? 1 : 0)) / QUIZ_QUESTIONS.length) *
      100;

  function handleSelectQuizOption(optionKey) {
    if (isCurrentAnswered) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionKey,
    }));
  }

  function handleNextQuestion() {
    if (currentQuizIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuizIdx((prev) => prev + 1);
    } else {
      setQuizFinished(true);
    }
  }

  function handleResetQuiz() {
    setCurrentQuizIdx(0);
    setSelectedAnswers({});
    setQuizFinished(false);
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      {/* Page Heading */}
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D17A5C]/25 bg-[#D17A5C]/10 px-3 py-1 text-xs font-medium text-[#D17A5C] dark:text-[#E28F72]">
          <Layers className="h-3.5 w-3.5" strokeWidth={2} />
          Hậu trường sáng tác
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#2D2A26] sm:text-3xl dark:text-[#F2EFE9]">
          Quá trình làm truyện cùng AI
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6E6A63] sm:text-base dark:text-[#A8A39B]">
          Khám phá cách con người và công cụ AI phối hợp qua từng công đoạn — từ ý tưởng kịch bản, vẽ tranh đến thiết kế trang web đọc truyện.
        </p>
      </div>

      <div className="space-y-8">
        {/* PHẦN 1: Công cụ AI đã sử dụng */}
        <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
              1. Công cụ AI đã sử dụng
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#D17A5C] dark:bg-[#141413] dark:text-[#E28F72]">
              <UserCheck className="h-3.5 w-3.5" strokeWidth={2} />
              Tất cả đều có sự phối hợp và tinh chỉnh từ người dùng
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {AI_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isSelected = tool.id === activeTool.id;

              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setSelectedToolId(tool.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#D17A5C] bg-[#D17A5C] text-white shadow-sm'
                      : 'border-[#EAE6DF] bg-[#FAF8F5]/80 text-[#2D2A26] hover:border-[#D17A5C]/50 dark:border-[#2E2C29] dark:bg-[#141413]/80 dark:text-[#F2EFE9]'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#D17A5C]/12 text-[#D17A5C] dark:bg-[#D17A5C]/20 dark:text-[#E28F72]'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold">{tool.name}</div>
                    <div
                      className={`text-xs ${
                        isSelected
                          ? 'text-white/90'
                          : 'text-[#6E6A63] dark:text-[#A8A39B]'
                      }`}
                    >
                      {tool.shortRole}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#D17A5C]/25 bg-[#FAF8F5] px-4 py-3 text-xs leading-relaxed text-[#2D2A26] sm:text-sm dark:bg-[#141413] dark:text-[#F2EFE9]">
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-[#D17A5C] dark:text-[#E28F72]"
              strokeWidth={2}
            />
            <div>
              <span className="font-semibold text-[#D17A5C] dark:text-[#E28F72]">
                {activeTool.name}:{' '}
              </span>
              <span className="text-[#6E6A63] dark:text-[#A8A39B]">
                {activeTool.detail}
              </span>
            </div>
          </div>
        </section>

        {/* PHẦN 2: Hành trình từng bước (Interactive Timeline) */}
        <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
              2. Hành trình từng bước
            </h2>
            <span className="text-xs text-[#6E6A63] dark:text-[#A8A39B]">
              Chọn từng mốc để xem chi tiết hậu trường
            </span>
          </div>

          {/* Desktop Horizontal Timeline (>= 768px) */}
          <div className="mt-6 hidden md:block">
            <div className="relative px-4">
              {/* Connecting line behind circles */}
              <div
                aria-hidden="true"
                className="absolute left-12 right-12 top-5 h-0.5 bg-[#EAE6DF] dark:bg-[#2E2C29]"
              />

              <div
                className="relative grid gap-4"
                style={{
                  gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
                }}
              >
                {steps.map((step) => {
                  const isActive = step.step_number === activeStep?.step_number;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveStepNum(step.step_number)}
                      className="group flex flex-col items-center text-center focus:outline-none"
                    >
                      <span
                        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all ${
                          isActive
                            ? 'scale-110 border-[#D17A5C] bg-[#D17A5C] text-white shadow-md'
                            : 'border-[#EAE6DF] bg-[#FFFFFF] text-[#6E6A63] group-hover:border-[#D17A5C] group-hover:text-[#D17A5C] dark:border-[#2E2C29] dark:bg-[#1E1D1B] dark:text-[#A8A39B]'
                        }`}
                      >
                        {step.step_number}
                      </span>
                      <span
                        className={`mt-2.5 text-xs font-semibold transition-colors ${
                          isActive
                            ? 'text-[#D17A5C] dark:text-[#E28F72]'
                            : 'text-[#2D2A26] group-hover:text-[#D17A5C] dark:text-[#F2EFE9]'
                        }`}
                      >
                        {step.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeStep && (
              <div className="mt-6 rounded-2xl border border-[#EAE6DF] bg-[#FAF8F5]/60 p-5 sm:p-6 dark:border-[#2E2C29] dark:bg-[#141413]/60">
                <StepDetailContent
                  step={activeStep}
                  selectedRoleId={selectedRoleId}
                  onSelectRole={setSelectedRoleId}
                  onOpenImage={setLightboxImage}
                />
              </div>
            )}
          </div>

          {/* Mobile Vertical Timeline (< 768px) */}
          <div className="mt-5 md:hidden">
            <div className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-0.5 before:bg-[#EAE6DF] dark:before:bg-[#2E2C29]">
              {steps.map((step) => {
                const isOpen = mobileOpenStepNum === step.step_number;
                return (
                  <div key={step.id} className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileOpenStepNum((prev) =>
                          prev === step.step_number ? null : step.step_number
                        )
                      }
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-4 py-3 text-left transition-colors hover:border-[#D17A5C]/60 dark:border-[#2E2C29] dark:bg-[#141413]"
                    >
                      <span
                        className={`absolute -left-6 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                          isOpen
                            ? 'border-[#D17A5C] bg-[#D17A5C] text-white'
                            : 'border-[#EAE6DF] bg-[#FFFFFF] text-[#6E6A63] dark:border-[#2E2C29] dark:bg-[#1E1D1B] dark:text-[#A8A39B]'
                        }`}
                      >
                        {step.step_number}
                      </span>

                      <div className="min-w-0 pl-2">
                        <div className="text-sm font-bold text-[#2D2A26] dark:text-[#F2EFE9]">
                          {step.title}
                        </div>
                        {step.summary && (
                          <div className="mt-0.5 line-clamp-1 text-xs text-[#6E6A63] dark:text-[#A8A39B]">
                            {step.summary}
                          </div>
                        )}
                      </div>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#6E6A63] transition-transform duration-200 dark:text-[#A8A39B] ${
                          isOpen ? 'rotate-180 text-[#D17A5C]' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="mt-2 rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] p-4 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
                        <StepDetailContent
                          step={step}
                          selectedRoleId={selectedRoleId}
                          onSelectRole={setSelectedRoleId}
                          onOpenImage={setLightboxImage}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PHẦN 3: Mini Quiz từ nội dung truyện */}
        <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-5 shadow-sm sm:p-6 dark:border-[#2E2C29] dark:bg-[#1E1D1B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A39B]">
                3. Mini Quiz từ nội dung truyện
              </h2>
              <p className="mt-1 text-xs text-[#6E6A63] dark:text-[#A8A39B]">
                Kiểm tra nhanh kiến thức về cách sử dụng AI hiệu quả và có trách nhiệm
              </p>
            </div>

            {!quizFinished && (
              <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-semibold text-[#D17A5C] dark:bg-[#141413] dark:text-[#E28F72]">
                Câu {currentQuizIdx + 1} / {QUIZ_QUESTIONS.length}
              </span>
            )}
          </div>

          {/* Progress bar */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EAE6DF] dark:bg-[#2E2C29]">
            <div
              className="h-full rounded-full bg-[#D17A5C] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {!quizFinished ? (
            <div className="mt-6">
              <h3 className="text-base font-bold leading-snug text-[#2D2A26] sm:text-lg dark:text-[#F2EFE9]">
                {currentQuestion.question}
              </h3>

              <div className="mt-4 space-y-2.5">
                {currentQuestion.options.map((opt) => {
                  const isPicked = currentSelectedKey === opt.key;
                  const isCorrectOption = opt.key === currentQuestion.correct;

                  let cardClass =
                    'border-[#EAE6DF] bg-[#FAF8F5]/80 text-[#2D2A26] hover:border-[#D17A5C]/60 dark:border-[#2E2C29] dark:bg-[#141413]/80 dark:text-[#F2EFE9]';

                  if (isCurrentAnswered) {
                    if (isCorrectOption) {
                      cardClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/35 dark:text-emerald-100';
                    } else if (isPicked) {
                      cardClass =
                        'border-red-400 bg-red-50 text-red-950 dark:border-red-500/70 dark:bg-red-950/35 dark:text-red-100';
                    } else {
                      cardClass =
                        'border-[#EAE6DF] bg-[#FAF8F5]/40 text-[#6E6A63] opacity-70 dark:border-[#2E2C29] dark:bg-[#141413]/40 dark:text-[#A8A39B]';
                    }
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={isCurrentAnswered}
                      onClick={() => handleSelectQuizOption(opt.key)}
                      className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-xs transition-all sm:text-sm ${cardClass}`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                          isCurrentAnswered && isCorrectOption
                            ? 'bg-emerald-600 text-white'
                            : isCurrentAnswered && isPicked
                            ? 'bg-red-600 text-white'
                            : 'bg-[#FFFFFF] text-[#D17A5C] border border-[#EAE6DF] dark:bg-[#1E1D1B] dark:border-[#2E2C29] dark:text-[#E28F72]'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="flex-1 leading-relaxed">{opt.text}</span>
                      {isCurrentAnswered && isCorrectOption && (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {isCurrentAnswered && isPicked && !isCorrectOption && (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isCurrentAnswered && (
                <div
                  className={`mt-4 rounded-xl border p-4 text-xs leading-relaxed sm:text-sm ${
                    isCurrentCorrect
                      ? 'border-emerald-200 bg-emerald-50/90 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                      : 'border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
                  }`}
                >
                  <p className="font-bold">
                    {isCurrentCorrect
                      ? 'Chính xác!'
                      : `Chưa chính xác. Đáp án đúng là ${currentQuestion.correct}.`}
                  </p>
                  <p className="mt-1">{currentQuestion.explanation}</p>
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  disabled={!isCurrentAnswered}
                  onClick={handleNextQuestion}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D17A5C] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#B9684C] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  <span>
                    {currentQuizIdx < QUIZ_QUESTIONS.length - 1
                      ? 'Câu tiếp theo'
                      : 'Xem kết quả'}
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-[#EAE6DF] bg-[#FAF8F5] p-6 text-center dark:border-[#2E2C29] dark:bg-[#141413]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D17A5C] dark:text-[#E28F72]">
                Hoàn thành Mini Quiz
              </p>
              <p className="mt-2 text-2xl font-bold text-[#2D2A26] sm:text-3xl dark:text-[#F2EFE9]">
                Bạn đạt {totalScore} / {QUIZ_QUESTIONS.length} câu đúng
              </p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#6E6A63] sm:text-sm dark:text-[#A8A39B]">
                {totalScore === QUIZ_QUESTIONS.length
                  ? 'Tuyệt vời! Bạn đã nắm vững nguyên tắc làm chủ AI và tự chủ tư duy trong học tập.'
                  : 'Hãy cùng xem lại câu chuyện để ghi nhớ trọn vẹn thông điệp về cách dùng AI có trách nhiệm nhé!'}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] sm:text-sm dark:border-[#2E2C29] dark:bg-[#1E1D1B] dark:text-[#F2EFE9]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  <span>Làm lại</span>
                </button>

                {onStartReading && (
                  <button
                    type="button"
                    onClick={onStartReading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#D17A5C] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#B9684C] sm:text-sm"
                  >
                    <BookOpen className="h-4 w-4" strokeWidth={2} />
                    <span>Đọc truyện ngay →</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title || 'Xem ảnh hậu trường'}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Đóng ảnh"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-[#141413] shadow-2xl"
          >
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title || 'Ảnh hậu trường'}
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </main>
  );
}
