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
