import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

/**
 * Fetches the latest comic along with its ordered chapters and pages from Supabase.
 * Returns null if Supabase is not configured, no data exists, or a query fails.
 */
export async function fetchLatestComic() {
  if (!supabase) return null;

  try {
    const { data: comic, error: comicError } = await supabase
      .from('comics')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (comicError || !comic) return null;

    const { data: chapters, error: chaptersError } = await supabase
      .from('chapters')
      .select('*')
      .eq('comic_id', comic.id)
      .order('chapter_number', { ascending: true });

    if (chaptersError || !chapters || chapters.length === 0) return null;

    const chapterIds = chapters.map((ch) => ch.id);
    const { data: pagesData, error: pagesError } = await supabase
      .from('pages')
      .select('*')
      .in('chapter_id', chapterIds)
      .order('page_number', { ascending: true });

    if (pagesError || !pagesData || pagesData.length === 0) return null;

    const chapterOrderMap = new Map(
      chapters.map((ch, idx) => [ch.id, idx])
    );

    const sortedPages = [...pagesData].sort((a, b) => {
      const chDiff =
        (chapterOrderMap.get(a.chapter_id) ?? 0) -
        (chapterOrderMap.get(b.chapter_id) ?? 0);
      if (chDiff !== 0) return chDiff;
      return (a.page_number ?? 0) - (b.page_number ?? 0);
    });

    const mappedPages = sortedPages.map((page, index) => ({
      id: page.id,
      page_number: index + 1,
      chapter_id: page.chapter_id,
      image_url: page.image_url,
      alt: `${comic.title} - Trang ${index + 1}`,
    }));

    const mappedChapters = chapters.map((ch) => {
      const firstPageIndex = mappedPages.findIndex(
        (p) => p.chapter_id === ch.id
      );
      return {
        id: ch.id,
        chapter_number: ch.chapter_number,
        label: ch.title
          ? `Chương ${ch.chapter_number}: ${ch.title}`
          : `Chương ${ch.chapter_number}`,
        startPage: firstPageIndex >= 0 ? firstPageIndex + 1 : 1,
      };
    });

    return {
      comic: {
        id: comic.id,
        slug: comic.slug,
        title: comic.title,
        author: comic.author || 'ComicsAI Studio',
        tag: comic.tag || `Truyện tranh · ${mappedPages.length} trang`,
        description: comic.description || '',
        coverUrl: comic.cover_url || mappedPages[0]?.image_url || '',
        totalPages: mappedPages.length,
        chapters: mappedChapters,
        nextEpisodeNote:
          comic.next_episode_note || 'Tập tiếp theo đang được thực hiện...',
      },
      pages: mappedPages,
    };
  } catch {
    return null;
  }
}

export const DEFAULT_PROCESS_STEPS = [
  {
    id: 'default-step-1',
    step_number: 1,
    title: 'Lên ý tưởng & Cốt truyện',
    summary: 'Xây dựng thông điệp học thuật, nhân vật và kịch bản phân cảnh cùng Gemini.',
    content:
      'Từ chủ đề về cách sử dụng AI có trách nhiệm trong học tập, người dùng cùng Gemini phác thảo xung đột chính, tâm lý nhân vật và chia nhịp câu chuyện thành từng trang rõ ràng.\nMọi lời thoại đều được biên tập lại để giữ giọng văn tự nhiên, gần gũi với học sinh – sinh viên.',
    images: [],
  },
  {
    id: 'default-step-2',
    step_number: 2,
    title: 'Vẽ truyện tranh',
    summary: 'Tạo hình minh họa và dàn trang truyện bằng Gemini NotebookLM.',
    content:
      'Dựa trên kịch bản từng trang, Gemini NotebookLM hỗ trợ trực quan hóa các khung tranh, biểu cảm nhân vật và bố cục dẫn mắt người đọc.\nNgười thực hiện kiểm tra độ đồng nhất tạo hình, chọn lọc khung hình đạt chất lượng và tinh chỉnh lại thứ tự trang.',
    images: [],
  },
  {
    id: 'default-step-3',
    step_number: 3,
    title: 'Thiết kế web',
    summary: 'Phối hợp Gemini + Antigravity xây dựng trải nghiệm đọc truyện và hậu trường.',
    content:
      'Trang web đọc truyện được thiết kế theo tông màu kem sáng ấm áp, hỗ trợ Dark Mode, đọc mượt trên cả máy tính lẫn điện thoại và tích hợp hệ thống quản trị nội dung.\nQuá trình phát triển vận hành theo mô hình phối hợp 3 vai trò giữa AI, công cụ lập trình và người kiểm soát.',
    images: [],
  },
  {
    id: 'default-step-4',
    step_number: 4,
    title: 'Kiểm chứng & Hoàn thiện',
    summary: 'Rà soát nội dung, kiểm thử giao diện thực tế và xuất bản.',
    content:
      'Toàn bộ trang truyện, câu hỏi ôn tập và tốc độ tải ảnh được kiểm tra kỹ trên nhiều kích thước màn hình.\nBước cuối cùng luôn là rà soát lại thông điệp học thuật để đảm bảo sản phẩm phản ánh đúng giá trị tự chủ tư duy.',
    images: [],
  },
];

/**
 * Fetches ordered AI process timeline steps from Supabase `process_steps` table.
 * Falls back to DEFAULT_PROCESS_STEPS if Supabase is unconfigured, empty, or fails.
 */
export async function fetchProcessSteps() {
  if (!supabase) return DEFAULT_PROCESS_STEPS;

  try {
    const { data, error } = await supabase
      .from('process_steps')
      .select('*')
      .order('step_number', { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_PROCESS_STEPS;
    }

    return data.map((step, index) => ({
      id: step.id ?? `step-${step.step_number ?? index + 1}`,
      step_number: step.step_number ?? index + 1,
      title: step.title || `Bước ${step.step_number ?? index + 1}`,
      summary: step.summary || '',
      content: step.content || '',
      images: Array.isArray(step.images) ? step.images.filter(Boolean) : [],
    }));
  } catch {
    return DEFAULT_PROCESS_STEPS;
  }
}

export const DEFAULT_AI_TOOLS = [
  {
    id: 'gemini',
    sort_order: 1,
    name: 'Gemini',
    short_desc: 'Lên ý tưởng và cốt truyện.',
    detail:
      'Phân tích chủ đề học thuật, phác thảo tuyến nhân vật, xây dựng xung đột kịch bản và chia nhịp thoại mạch lạc cho từng trang truyện.',
  },
  {
    id: 'notebooklm',
    sort_order: 2,
    name: 'Gemini NotebookLM',
    short_desc: 'Vẽ truyện tranh.',
    detail:
      'Chuyển hóa kịch bản thành khung tranh minh họa nhất quán, thể hiện biểu cảm nhân vật và bố cục dẫn mắt trực quan.',
  },
  {
    id: 'antigravity',
    sort_order: 3,
    name: 'Gemini + Antigravity',
    short_desc: 'Thiết kế web.',
    detail:
      'Lên kiến trúc giao diện, triển khai mã nguồn trang đọc truyện, tối ưu Dark Mode, responsive và tích hợp hệ thống quản trị.',
  },
];

/**
 * Fetches ordered AI tools from Supabase `ai_tools` table.
 * Falls back to DEFAULT_AI_TOOLS if Supabase is unconfigured, empty, or fails.
 */
export async function fetchAiTools() {
  if (!supabase) return DEFAULT_AI_TOOLS;

  try {
    const { data, error } = await supabase
      .from('ai_tools')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_AI_TOOLS;
    }

    return data.map((tool, index) => ({
      id: tool.id ?? `ai-tool-${tool.sort_order ?? index + 1}`,
      sort_order: tool.sort_order ?? index + 1,
      name:
        tool.name ||
        DEFAULT_AI_TOOLS[index]?.name ||
        `Công cụ ${index + 1}`,
      short_desc: tool.short_desc || '',
      detail: tool.detail || '',
    }));
  } catch {
    return DEFAULT_AI_TOOLS;
  }
}
