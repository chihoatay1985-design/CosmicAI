import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import SmartImage from './SmartImage';

const COMICS_BUCKET = 'comics';
const COMIC_CACHE_KEY = 'comicsai-latest-comic-v1';
const STORAGE_REMOVE_BATCH_SIZE = 100;

function extractStoragePath(url, bucket = COMICS_BUCKET) {
  if (!url || typeof url !== 'string') return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const markerIndex = url.indexOf(marker);
  if (markerIndex === -1) return null;

  const rawPath = url.slice(markerIndex + marker.length).split('?')[0].split('#')[0];
  if (!rawPath) return null;

  try {
    return decodeURIComponent(rawPath) || null;
  } catch {
    return null;
  }
}

function slugify(text) {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeFilename(filename) {
  const raw = String(filename || 'image').trim();
  const lastDot = raw.lastIndexOf('.');
  const base = lastDot > 0 ? raw.slice(0, lastDot) : raw;
  const ext =
    lastDot > 0 ? raw.slice(lastDot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  const cleanBase = slugify(base) || 'image';
  return ext ? `${cleanBase}.${ext}` : cleanBase;
}

function reorderList(list, fromIndex, toIndex) {
  if (
    !Array.isArray(list) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export default function AdminPage({ onBackToReader }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Comics state
  const [comics, setComics] = useState([]);
  const [selectedComicId, setSelectedComicId] = useState('');
  const [comicForm, setComicForm] = useState({
    slug: '',
    title: '',
    author: '',
    description: '',
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [comicSaving, setComicSaving] = useState(false);
  const [comicNotice, setComicNotice] = useState(null);
  const [editComicForm, setEditComicForm] = useState({
    title: '',
    author: '',
    description: '',
  });
  const [comicEditSaving, setComicEditSaving] = useState(false);
  const [comicDeleteTarget, setComicDeleteTarget] = useState(null);
  const [comicDeleting, setComicDeleting] = useState(false);

  // Chapters state
  const [chapters, setChapters] = useState([]);
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [chapterForm, setChapterForm] = useState({
    chapter_number: 1,
    title: '',
  });
  const [chapterSaving, setChapterSaving] = useState(false);
  const [chapterNotice, setChapterNotice] = useState(null);
  const [editChapterTitle, setEditChapterTitle] = useState('');
  const [chapterEditSaving, setChapterEditSaving] = useState(false);

  // Existing pages state
  const [pages, setPages] = useState([]);
  const [pagesLoading, setPagesLoading] = useState(false);
  const [pagesError, setPagesError] = useState('');
  const [pageReplaceStatus, setPageReplaceStatus] = useState({});
  const [pagesOrderDirty, setPagesOrderDirty] = useState(false);
  const [pagesOrderSaving, setPagesOrderSaving] = useState(false);
  const [pagesOrderNotice, setPagesOrderNotice] = useState(null);
  const [draggedPageIndex, setDraggedPageIndex] = useState(null);
  const [dragOverPageIndex, setDragOverPageIndex] = useState(null);

  // Upload queue state
  const [uploadItems, setUploadItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadSummary, setUploadSummary] = useState(null);

  // Process steps (Timeline) state
  const [processSteps, setProcessSteps] = useState([]);
  const [selectedStepId, setSelectedStepId] = useState('');
  const [processForm, setProcessForm] = useState({
    title: '',
    summary: '',
    content: '',
  });
  const [processLoading, setProcessLoading] = useState(false);
  const [processSaving, setProcessSaving] = useState(false);
  const [processUploading, setProcessUploading] = useState(false);
  const [processDeletingUrl, setProcessDeletingUrl] = useState('');
  const [processNotice, setProcessNotice] = useState(null);
  const [processOrderDirty, setProcessOrderDirty] = useState(false);
  const [processOrderSaving, setProcessOrderSaving] = useState(false);
  const [draggedProcessImageIndex, setDraggedProcessImageIndex] = useState(null);
  const [dragOverProcessImageIndex, setDragOverProcessImageIndex] = useState(null);

  // AI Tools state
  const [aiTools, setAiTools] = useState([]);
  const [aiToolsLoading, setAiToolsLoading] = useState(false);
  const [aiToolSavingId, setAiToolSavingId] = useState(null);
  const [aiToolsNotice, setAiToolsNotice] = useState(null);

  const hasLoadedRef = useRef(false);
  const currentUserIdRef = useRef(null);
  const userId = session?.user?.id ?? null;

  function clearAdminData() {
    setComics([]);
    setChapters([]);
    setPages([]);
    setPageReplaceStatus({});
    setPagesOrderDirty(false);
    setPagesOrderSaving(false);
    setPagesOrderNotice(null);
    setDraggedPageIndex(null);
    setDragOverPageIndex(null);
    setSelectedComicId('');
    setSelectedChapterId('');
    setUploadItems([]);
    setUploadSummary(null);
    setProcessSteps([]);
    setSelectedStepId('');
    setProcessForm({ title: '', summary: '', content: '' });
    setProcessNotice(null);
    setProcessOrderDirty(false);
    setProcessOrderSaving(false);
    setDraggedProcessImageIndex(null);
    setDragOverProcessImageIndex(null);
    setAiTools([]);
    setAiToolSavingId(null);
    setAiToolsNotice(null);
  }

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    async function initAuth() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        const initialSession = data?.session ?? null;
        currentUserIdRef.current = initialSession?.user?.id ?? null;
        setSession(initialSession);
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      if (
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED' ||
        event === 'INITIAL_SESSION'
      ) {
        return;
      }

      if (event === 'SIGNED_OUT') {
        hasLoadedRef.current = false;
        currentUserIdRef.current = null;
        setSession(null);
        setAuthLoading(false);
        clearAdminData();
        return;
      }

      if (event === 'SIGNED_IN') {
        const nextUserId = nextSession?.user?.id ?? null;
        if (!nextUserId) return;

        if (hasLoadedRef.current && currentUserIdRef.current === nextUserId) {
          return;
        }

        hasLoadedRef.current = false;
        currentUserIdRef.current = nextUserId;
        setSession(nextSession);
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !userId) return;
    if (hasLoadedRef.current && currentUserIdRef.current === userId) return;

    hasLoadedRef.current = true;
    currentUserIdRef.current = userId;
    loadComics();
    loadProcessSteps();
    loadAiTools();
  }, [userId]);

  useEffect(() => {
    if (!supabase || !userId || !selectedComicId) {
      setChapters([]);
      setSelectedChapterId('');
      return;
    }
    loadChapters(selectedComicId);
  }, [userId, selectedComicId]);

  useEffect(() => {
    const current = comics.find((c) => String(c.id) === String(selectedComicId));
    if (current) {
      setEditComicForm({
        title: current.title || '',
        author: current.author || '',
        description: current.description || '',
      });
    } else {
      setEditComicForm({ title: '', author: '', description: '' });
    }
  }, [selectedComicId, comics]);

  useEffect(() => {
    const current = chapters.find((ch) => String(ch.id) === String(selectedChapterId));
    setEditChapterTitle(current ? current.title || '' : '');
  }, [selectedChapterId, chapters]);

  useEffect(() => {
    if (!supabase || !userId || !selectedChapterId) {
      setPages([]);
      setPagesError('');
      setPageReplaceStatus({});
      setPagesOrderDirty(false);
      setPagesOrderNotice(null);
      setDraggedPageIndex(null);
      setDragOverPageIndex(null);
      return;
    }
    loadPages(selectedChapterId);
  }, [userId, selectedChapterId]);

  useEffect(() => {
    const current = processSteps.find(
      (s) => String(s.id) === String(selectedStepId)
    );
    if (current) {
      setProcessForm({
        title: current.title || '',
        summary: current.summary || '',
        content: current.content || '',
      });
    } else {
      setProcessForm({ title: '', summary: '', content: '' });
    }
  }, [selectedStepId, processSteps]);

  async function loadComics() {
    const { data, error } = await supabase
      .from('comics')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setComicNotice({ type: 'error', message: `Không thể tải danh sách truyện: ${error.message}` });
      return;
    }

    setComics(data || []);
    if (data && data.length > 0 && !selectedComicId) {
      setSelectedComicId(String(data[0].id));
    }
  }

  async function loadChapters(comicId) {
    const { data, error } = await supabase
      .from('chapters')
      .select('*')
      .eq('comic_id', comicId)
      .order('chapter_number', { ascending: true });

    if (error) {
      setChapterNotice({ type: 'error', message: `Không thể tải danh sách chương: ${error.message}` });
      return;
    }

    const list = data || [];
    setChapters(list);
    if (list.length > 0) {
      setSelectedChapterId(String(list[0].id));
      const maxChapter = Math.max(...list.map((c) => Number(c.chapter_number) || 0));
      setChapterForm((prev) => ({ ...prev, chapter_number: maxChapter + 1 }));
    } else {
      setSelectedChapterId('');
      setChapterForm((prev) => ({ ...prev, chapter_number: 1 }));
    }
  }

  async function loadPages(chapterId) {
    if (!supabase || !chapterId) return;
    setPagesLoading(true);
    setPagesError('');

    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('chapter_id', chapterId)
      .order('page_number', { ascending: true });

    setPagesLoading(false);

    if (error) {
      setPages([]);
      setPagesError(`Không thể tải danh sách trang: ${error.message}`);
      return;
    }

    setPages(data || []);
    setPageReplaceStatus({});
    setPagesOrderDirty(false);
    setPagesOrderNotice(null);
    setDraggedPageIndex(null);
    setDragOverPageIndex(null);
  }

  async function handleLogin(e) {
    e.preventDefault();
    if (!supabase) return;
    setLoginError('');
    setLoginSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoginSubmitting(false);
    if (error) {
      setLoginError(error.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại email và mật khẩu.');
    } else {
      setPassword('');
    }
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
    hasLoadedRef.current = false;
    currentUserIdRef.current = null;
    setSession(null);
    clearAdminData();
  }

  async function loadProcessSteps() {
    if (!supabase) return;
    setProcessLoading(true);
    const { data, error } = await supabase
      .from('process_steps')
      .select('*')
      .order('step_number', { ascending: true });

    setProcessLoading(false);

    if (error) {
      setProcessNotice({
        type: 'error',
        message: `Không thể tải danh sách mốc Timeline: ${error.message}`,
      });
      return;
    }

    const normalized = (data || []).map((step) => ({
      ...step,
      images: Array.isArray(step.images) ? step.images.filter(Boolean) : [],
    }));
    setProcessSteps(normalized);
    if (normalized.length > 0) {
      setSelectedStepId((prev) =>
        normalized.some((s) => String(s.id) === String(prev))
          ? prev
          : String(normalized[0].id)
      );
    }
  }

  async function loadAiTools() {
    if (!supabase) return;
    setAiToolsLoading(true);
    const { data, error } = await supabase
      .from('ai_tools')
      .select('*')
      .order('sort_order', { ascending: true });

    setAiToolsLoading(false);

    if (error) {
      setAiToolsNotice({
        type: 'error',
        message: `Không thể tải danh sách Công cụ AI: ${error.message}`,
      });
      return;
    }

    setAiTools(data || []);
  }

  function handleAiToolFieldChange(toolId, field, value) {
    setAiTools((prev) =>
      prev.map((item) =>
        String(item.id) === String(toolId) ? { ...item, [field]: value } : item
      )
    );
  }

  async function handleSaveAiTool(tool) {
    if (!supabase || !tool) return;

    const cleanName = (tool.name || '').trim();
    if (!cleanName) {
      setAiToolsNotice({
        type: 'error',
        message: 'Tên công cụ không được để trống.',
      });
      return;
    }

    setAiToolSavingId(tool.id);
    setAiToolsNotice(null);

    const payload = {
      name: cleanName,
      short_desc: (tool.short_desc || '').trim(),
      detail: (tool.detail || '').trim(),
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('ai_tools')
      .update(payload)
      .eq('id', tool.id);

    setAiToolSavingId(null);

    if (error) {
      setAiToolsNotice({
        type: 'error',
        message: `Lỗi lưu "${cleanName}": ${error.message}`,
      });
      return;
    }

    setAiTools((prev) =>
      prev.map((item) =>
        String(item.id) === String(tool.id) ? { ...item, ...payload } : item
      )
    );
    setAiToolsNotice({
      type: 'success',
      message: `Đã lưu thay đổi cho "${cleanName}".`,
    });
  }

  async function handleSaveProcessStep(e) {
    e.preventDefault();
    if (!supabase || !selectedStep) return;

    const cleanTitle = processForm.title.trim();
    if (!cleanTitle) {
      setProcessNotice({ type: 'error', message: 'Tiêu đề mốc không được để trống.' });
      return;
    }

    setProcessSaving(true);
    setProcessNotice(null);

    const payload = {
      title: cleanTitle,
      summary: processForm.summary.trim(),
      content: processForm.content,
    };

    const { error } = await supabase
      .from('process_steps')
      .update(payload)
      .eq('id', selectedStep.id);

    setProcessSaving(false);

    if (error) {
      setProcessNotice({
        type: 'error',
        message: `Lỗi lưu mốc ${selectedStep.step_number}: ${error.message}`,
      });
      return;
    }

    setProcessSteps((prev) =>
      prev.map((step) =>
        String(step.id) === String(selectedStep.id)
          ? { ...step, ...payload }
          : step
      )
    );
    setProcessNotice({
      type: 'success',
      message: `Đã lưu thông tin Mốc ${selectedStep.step_number}: "${cleanTitle}".`,
    });
  }

  async function handleUploadProcessImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!supabase || !selectedStep || files.length === 0) return;

    setProcessUploading(true);
    setProcessNotice(null);

    const uploadedUrls = [];
    const failedFiles = [];

    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const cleanName = sanitizeFilename(file.name);
        const storagePath = `process/step-${selectedStep.step_number}/${Date.now()}_${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from(COMICS_BUCKET)
          .upload(storagePath, file, {
            upsert: false,
            contentType: file.type || undefined,
          });

        if (uploadError) {
          failedFiles.push(`${file.name} (${uploadError.message})`);
          continue;
        }

        const { data: urlData } = supabase.storage
          .from(COMICS_BUCKET)
          .getPublicUrl(storagePath);

        if (urlData?.publicUrl) {
          uploadedUrls.push(urlData.publicUrl);
        } else {
          failedFiles.push(`${file.name} (không lấy được public URL)`);
        }
      }

      if (uploadedUrls.length > 0) {
        const existingImages = Array.isArray(selectedStep.images)
          ? selectedStep.images
          : [];
        const nextImages = [...existingImages, ...uploadedUrls];

        const { error: updateError } = await supabase
          .from('process_steps')
          .update({ images: nextImages })
          .eq('id', selectedStep.id);

        if (updateError) {
          throw updateError;
        }

        setProcessSteps((prev) =>
          prev.map((step) =>
            String(step.id) === String(selectedStep.id)
              ? { ...step, images: nextImages }
              : step
          )
        );
      }

      if (failedFiles.length === 0) {
        setProcessNotice({
          type: 'success',
          message: `Đã tải lên ${uploadedUrls.length} ảnh cho Mốc ${selectedStep.step_number}.`,
        });
      } else {
        setProcessNotice({
          type: 'error',
          message: `Tải thành công ${uploadedUrls.length} ảnh, lỗi ${failedFiles.length} ảnh: ${failedFiles.join('; ')}`,
        });
      }
    } catch (err) {
      setProcessNotice({
        type: 'error',
        message: `Lỗi cập nhật ảnh mốc: ${err?.message || 'Không xác định'}`,
      });
    } finally {
      setProcessUploading(false);
    }
  }

  async function handleDeleteProcessImage(imageUrl) {
    if (!supabase || !selectedStep || !imageUrl) return;

    setProcessDeletingUrl(imageUrl);
    setProcessNotice(null);

    try {
      const existingImages = Array.isArray(selectedStep.images)
        ? selectedStep.images
        : [];
      const nextImages = existingImages.filter((url) => url !== imageUrl);

      const { error: updateError } = await supabase
        .from('process_steps')
        .update({ images: nextImages })
        .eq('id', selectedStep.id);

      if (updateError) throw updateError;

      setProcessSteps((prev) =>
        prev.map((step) =>
          String(step.id) === String(selectedStep.id)
            ? { ...step, images: nextImages }
            : step
        )
      );

      let storageWarning = '';
      const storagePath = extractStoragePath(imageUrl, COMICS_BUCKET);
      if (storagePath) {
        const { error: removeError } = await supabase.storage
          .from(COMICS_BUCKET)
          .remove([storagePath]);
        if (removeError) {
          storageWarning = ` (chưa xóa được file trên Storage: ${removeError.message})`;
        }
      }

      setProcessNotice({
        type: 'success',
        message: `Đã xóa ảnh khỏi Mốc ${selectedStep.step_number}${storageWarning}.`,
      });
    } catch (err) {
      setProcessNotice({
        type: 'error',
        message: `Lỗi xóa ảnh: ${err?.message || 'Không thể xóa ảnh.'}`,
      });
    } finally {
      setProcessDeletingUrl('');
    }
  }

  function moveProcessImage(fromIndex, toIndex) {
    if (!selectedStep || processOrderSaving) return;
    const currentImages = Array.isArray(selectedStep.images)
      ? selectedStep.images
      : [];
    const nextImages = reorderList(currentImages, fromIndex, toIndex);
    if (nextImages === currentImages) return;

    setProcessSteps((prev) =>
      prev.map((step) =>
        String(step.id) === String(selectedStep.id)
          ? { ...step, images: nextImages }
          : step
      )
    );
    setProcessOrderDirty(true);
    setProcessNotice(null);
  }

  async function handleSaveProcessImagesOrder() {
    if (!supabase || !selectedStep || processOrderSaving) return;

    const currentImages = Array.isArray(selectedStep.images)
      ? selectedStep.images
      : [];
    setProcessOrderSaving(true);
    setProcessNotice(null);

    try {
      const updatedAt = new Date().toISOString();
      const { error } = await supabase
        .from('process_steps')
        .update({
          images: currentImages,
          updated_at: updatedAt,
        })
        .eq('id', selectedStep.id);

      if (error) throw error;

      setProcessSteps((prev) =>
        prev.map((step) =>
          String(step.id) === String(selectedStep.id)
            ? { ...step, images: currentImages, updated_at: updatedAt }
            : step
        )
      );
      setProcessOrderDirty(false);
      setProcessNotice({
        type: 'success',
        message: `Đã lưu thứ tự ${currentImages.length} ảnh cho Mốc ${selectedStep.step_number}.`,
      });
    } catch (err) {
      setProcessNotice({
        type: 'error',
        message: `Lỗi lưu thứ tự ảnh mốc ${selectedStep.step_number}: ${err?.message || 'Không thể cập nhật.'}`,
      });
    } finally {
      setProcessOrderSaving(false);
    }
  }

  async function handleCreateComic(e) {
    e.preventDefault();
    if (!supabase) return;

    const cleanTitle = comicForm.title.trim();
    const cleanSlug = (comicForm.slug.trim() || slugify(cleanTitle)).toLowerCase();

    if (!cleanTitle || !cleanSlug) {
      setComicNotice({ type: 'error', message: 'Vui lòng nhập tên truyện và slug hợp lệ.' });
      return;
    }

    setComicSaving(true);
    setComicNotice(null);

    const { data, error } = await supabase
      .from('comics')
      .insert({
        slug: cleanSlug,
        title: cleanTitle,
        author: comicForm.author.trim() || 'ComicsAI Studio',
        description: comicForm.description.trim(),
      })
      .select()
      .single();

    setComicSaving(false);

    if (error) {
      setComicNotice({ type: 'error', message: `Lỗi tạo truyện: ${error.message}` });
      return;
    }

    setComics((prev) => [data, ...prev]);
    setSelectedComicId(String(data.id));
    setComicForm({ slug: '', title: '', author: '', description: '' });
    setSlugTouched(false);
    setComicNotice({ type: 'success', message: `Đã tạo truyện "${data.title}".` });
  }

  async function handleUpdateComic(e) {
    e.preventDefault();
    if (!supabase || !selectedComic) return;

    const cleanTitle = editComicForm.title.trim();
    const cleanAuthor = editComicForm.author.trim() || 'ComicsAI Studio';
    const cleanDescription = editComicForm.description.trim();

    if (!cleanTitle) {
      setComicNotice({ type: 'error', message: 'Tên truyện không được để trống.' });
      return;
    }

    setComicEditSaving(true);
    setComicNotice(null);

    const { error } = await supabase
      .from('comics')
      .update({
        title: cleanTitle,
        author: cleanAuthor,
        description: cleanDescription,
      })
      .eq('id', selectedComic.id);

    setComicEditSaving(false);

    if (error) {
      setComicNotice({ type: 'error', message: `Lỗi cập nhật truyện: ${error.message}` });
      return;
    }

    setComics((prev) =>
      prev.map((c) =>
        String(c.id) === String(selectedComic.id)
          ? { ...c, title: cleanTitle, author: cleanAuthor, description: cleanDescription }
          : c
      )
    );
    setComicNotice({ type: 'success', message: `Đã lưu thay đổi cho truyện "${cleanTitle}".` });
  }

  async function handleDeleteComic() {
    if (!supabase || !comicDeleteTarget || comicDeleting) return;

    const targetComic = comicDeleteTarget;
    setComicDeleting(true);
    setComicNotice(null);

    try {
      // 1. Collect all chapter IDs and page image URLs before deleting DB rows
      const { data: comicChapters, error: chaptersQueryError } = await supabase
        .from('chapters')
        .select('id')
        .eq('comic_id', targetComic.id);

      if (chaptersQueryError) throw chaptersQueryError;

      const chapterIds = (comicChapters || []).map((ch) => ch.id);
      let comicPages = [];

      if (chapterIds.length > 0) {
        const { data: pagesData, error: pagesQueryError } = await supabase
          .from('pages')
          .select('image_url')
          .in('chapter_id', chapterIds);

        if (pagesQueryError) throw pagesQueryError;
        comicPages = pagesData || [];
      }

      const pathSet = new Set();
      [
        targetComic.cover_url,
        targetComic.thumbnail_url,
        ...comicPages.map((p) => p.image_url),
      ].forEach((url) => {
        const relativePath = extractStoragePath(url, COMICS_BUCKET);
        if (relativePath) {
          pathSet.add(relativePath);
        }
      });

      const storagePaths = Array.from(pathSet);

      // 2. Remove collected files from Storage in batches of max 100 (non-blocking on partial failures)
      if (storagePaths.length > 0) {
        try {
          for (let i = 0; i < storagePaths.length; i += STORAGE_REMOVE_BATCH_SIZE) {
            const batch = storagePaths.slice(i, i + STORAGE_REMOVE_BATCH_SIZE);
            const { error: removeError } = await supabase.storage
              .from(COMICS_BUCKET)
              .remove(batch);
            if (removeError) {
              console.warn('Không thể xóa một số ảnh trên Supabase Storage:', removeError);
            }
          }
        } catch (storageErr) {
          console.warn('Lỗi khi dọn ảnh trên Supabase Storage:', storageErr);
        }
      }

      // 3. Delete related DB records (pages -> chapters -> comic)
      if (chapterIds.length > 0) {
        const { error: deletePagesError } = await supabase
          .from('pages')
          .delete()
          .in('chapter_id', chapterIds);

        if (deletePagesError) throw deletePagesError;

        const { error: deleteChaptersError } = await supabase
          .from('chapters')
          .delete()
          .eq('comic_id', targetComic.id);

        if (deleteChaptersError) throw deleteChaptersError;
      }

      const { error: deleteComicError } = await supabase
        .from('comics')
        .delete()
        .eq('id', targetComic.id);

      if (deleteComicError) throw deleteComicError;

      // 4. Update local state & clear client cache
      const remainingComics = comics.filter(
        (c) => String(c.id) !== String(targetComic.id)
      );
      setComics(remainingComics);

      if (String(selectedComicId) === String(targetComic.id)) {
        setSelectedComicId(remainingComics[0]?.id ? String(remainingComics[0].id) : '');
        setChapters([]);
        setSelectedChapterId('');
        setPages([]);
        setPageReplaceStatus({});
        setUploadItems([]);
        setUploadSummary(null);
      }

      try {
        localStorage.removeItem(COMIC_CACHE_KEY);
      } catch {
        // Ignore storage access errors
      }

      setComicDeleteTarget(null);
      setComicNotice({
        type: 'success',
        message: `Đã xóa vĩnh viễn truyện "${targetComic.title}" cùng toàn bộ chương, trang và ảnh liên quan.`,
      });
    } catch (err) {
      console.error('Lỗi khi xóa truyện:', err);
      setComicDeleteTarget(null);
      setComicNotice({
        type: 'error',
        message: `Lỗi xóa truyện: ${err?.message || 'Không thể xóa truyện.'}`,
      });
    } finally {
      setComicDeleting(false);
    }
  }

  async function handleCreateChapter(e) {
    e.preventDefault();
    if (!supabase || !selectedComicId) return;

    const chNum = Number(chapterForm.chapter_number);
    if (!Number.isFinite(chNum) || chNum < 1) {
      setChapterNotice({ type: 'error', message: 'Số chương phải là số nguyên dương.' });
      return;
    }

    setChapterSaving(true);
    setChapterNotice(null);

    const { data, error } = await supabase
      .from('chapters')
      .insert({
        comic_id: selectedComicId,
        chapter_number: chNum,
        title: chapterForm.title.trim() || `Chương ${chNum}`,
      })
      .select()
      .single();

    setChapterSaving(false);

    if (error) {
      setChapterNotice({ type: 'error', message: `Lỗi tạo chương: ${error.message}` });
      return;
    }

    const updated = [...chapters, data].sort(
      (a, b) => (a.chapter_number ?? 0) - (b.chapter_number ?? 0)
    );
    setChapters(updated);
    setSelectedChapterId(String(data.id));
    setChapterForm({ chapter_number: chNum + 1, title: '' });
    setChapterNotice({ type: 'success', message: `Đã tạo Chương ${data.chapter_number}.` });
  }

  async function handleUpdateChapterTitle(e) {
    e.preventDefault();
    if (!supabase || !selectedChapter) return;

    const cleanTitle = editChapterTitle.trim() || `Chương ${selectedChapter.chapter_number}`;
    setChapterEditSaving(true);
    setChapterNotice(null);

    const { error } = await supabase
      .from('chapters')
      .update({ title: cleanTitle })
      .eq('id', selectedChapter.id);

    setChapterEditSaving(false);

    if (error) {
      setChapterNotice({ type: 'error', message: `Lỗi cập nhật tiêu đề chương: ${error.message}` });
      return;
    }

    setChapters((prev) =>
      prev.map((ch) =>
        String(ch.id) === String(selectedChapter.id) ? { ...ch, title: cleanTitle } : ch
      )
    );
    setChapterNotice({
      type: 'success',
      message: `Đã lưu tiêu đề cho Chương ${selectedChapter.chapter_number}.`,
    });
  }

  async function handleReplacePageImage(page, file) {
    if (!supabase || !selectedComic || !selectedChapter || !file) return;

    setPageReplaceStatus((prev) => ({
      ...prev,
      [page.id]: { status: 'uploading', message: 'Đang tải ảnh mới...' },
    }));

    try {
      const rawExt = file.name.includes('.')
        ? file.name.split('.').pop().toLowerCase()
        : 'webp';
      const ext = rawExt === 'webp' || file.type === 'image/webp' ? 'webp' : rawExt;
      const paddedPage = String(page.page_number).padStart(3, '0');
      const newStoragePath = `${selectedComic.slug}/${selectedChapter.chapter_number}/${paddedPage}_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('comics')
        .upload(newStoragePath, file, {
          upsert: true,
          contentType: file.type || undefined,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('comics')
        .getPublicUrl(newStoragePath);

      const newPublicUrl = urlData?.publicUrl;
      if (!newPublicUrl) {
        throw new Error('Không lấy được public URL mới từ Supabase Storage.');
      }

      const { error: updateError } = await supabase
        .from('pages')
        .update({ image_url: newPublicUrl })
        .eq('id', page.id);

      if (updateError) throw updateError;

      setPages((prev) =>
        prev.map((p) => (p.id === page.id ? { ...p, image_url: newPublicUrl } : p))
      );

      let cleanupWarning = '';
      try {
        const marker = '/storage/v1/object/public/comics/';
        const oldUrl = page.image_url || '';
        const markerIndex = oldUrl.indexOf(marker);
        if (markerIndex !== -1) {
          const rawOldPath = oldUrl.slice(markerIndex + marker.length).split('?')[0];
          const oldPath = decodeURIComponent(rawOldPath);
          if (oldPath && oldPath !== newStoragePath) {
            const { error: removeError } = await supabase.storage
              .from('comics')
              .remove([oldPath]);
            if (removeError) {
              cleanupWarning = `Không thể xóa ảnh cũ (${removeError.message})`;
            }
          }
        }
      } catch (cleanupErr) {
        cleanupWarning = `Không thể xóa ảnh cũ (${cleanupErr?.message || 'lỗi không xác định'})`;
      }

      setPageReplaceStatus((prev) => ({
        ...prev,
        [page.id]: cleanupWarning
          ? {
              status: 'warning',
              message: `Đã cập nhật trang thành công. Cảnh báo: ${cleanupWarning}`,
            }
          : {
              status: 'success',
              message: 'Đã thay ảnh và xóa ảnh cũ thành công.',
            },
      }));
    } catch (err) {
      setPageReplaceStatus((prev) => ({
        ...prev,
        [page.id]: {
          status: 'error',
          message: err?.message || 'Lỗi thay ảnh trang.',
        },
      }));
    }
  }

  function movePageItem(fromIndex, toIndex) {
    if (pagesOrderSaving) return;
    setPages((prev) => {
      const reordered = reorderList(prev, fromIndex, toIndex);
      if (reordered === prev) return prev;
      return reordered.map((item, idx) => ({
        ...item,
        page_number: idx + 1,
      }));
    });
    setPagesOrderDirty(true);
    setPagesOrderNotice(null);
  }

  async function handleSavePagesOrder() {
    if (!supabase || !selectedChapter || pages.length === 0 || pagesOrderSaving) {
      return;
    }

    setPagesOrderSaving(true);
    setPagesOrderNotice(null);

    try {
      const renumbered = pages.map((page, idx) => ({
        ...page,
        page_number: idx + 1,
      }));

      // Use a temporary large positive offset to avoid UNIQUE(chapter_id, page_number) collisions
      const tempOffset = Math.max(100000, renumbered.length + 1000);

      const tempResults = await Promise.all(
        renumbered.map((page, i) =>
          supabase
            .from('pages')
            .update({ page_number: tempOffset + i + 1 })
            .eq('id', page.id)
        )
      );
      const firstTempError = tempResults.find((res) => res.error)?.error;
      if (firstTempError) throw firstTempError;

      const finalResults = await Promise.all(
        renumbered.map((page) =>
          supabase
            .from('pages')
            .update({ page_number: page.page_number })
            .eq('id', page.id)
        )
      );
      const firstFinalError = finalResults.find((res) => res.error)?.error;
      if (firstFinalError) throw firstFinalError;

      setPages(renumbered);
      setPagesOrderDirty(false);
      setPagesOrderNotice({
        type: 'success',
        message: `Đã lưu thứ tự ${renumbered.length} trang cho Chương ${selectedChapter.chapter_number}.`,
      });

      try {
        localStorage.removeItem(COMIC_CACHE_KEY);
      } catch {
        // Ignore storage access errors
      }
    } catch (err) {
      setPagesOrderNotice({
        type: 'error',
        message: `Lỗi lưu thứ tự trang: ${err?.message || 'Không thể cập nhật thứ tự trang.'}`,
      });
    } finally {
      setPagesOrderSaving(false);
    }
  }

  function handleFilesSelected(e) {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;

    const sorted = [...fileList].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );

    const items = sorted.map((file, idx) => ({
      id: `${file.name}-${idx}-${file.size}`,
      file,
      pageNumber: idx + 1,
      status: 'pending', // 'pending' | 'uploading' | 'success' | 'error'
      progress: 0,
      errorMessage: '',
    }));

    setUploadItems(items);
    setUploadSummary(null);
    e.target.value = '';
  }

  async function handleUploadAll() {
    const activeComic = comics.find((c) => String(c.id) === String(selectedComicId));
    const activeChapter = chapters.find((ch) => String(ch.id) === String(selectedChapterId));

    if (!activeComic || !activeChapter) {
      setUploadSummary({
        type: 'error',
        message: 'Vui lòng chọn hoặc tạo truyện và chương trước khi tải ảnh lên.',
      });
      return;
    }

    if (uploadItems.length === 0) {
      setUploadSummary({
        type: 'error',
        message: 'Vui lòng chọn ít nhất một file ảnh.',
      });
      return;
    }

    setUploading(true);
    setUploadSummary(null);

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < uploadItems.length; i += 1) {
      const item = uploadItems[i];

      setUploadItems((prev) =>
        prev.map((entry, idx) =>
          idx === i
            ? { ...entry, status: 'uploading', progress: 25, errorMessage: '' }
            : entry
        )
      );

      try {
        const rawExt = item.file.name.includes('.')
          ? item.file.name.split('.').pop().toLowerCase()
          : 'webp';
        const ext = rawExt === 'webp' || item.file.type === 'image/webp' ? 'webp' : rawExt;
        const paddedPage = String(item.pageNumber).padStart(3, '0');
        const storagePath = `${activeComic.slug}/${activeChapter.chapter_number}/${paddedPage}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('comics')
          .upload(storagePath, item.file, {
            upsert: true,
            contentType: item.file.type || undefined,
          });

        if (uploadError) throw uploadError;

        setUploadItems((prev) =>
          prev.map((entry, idx) => (idx === i ? { ...entry, progress: 70 } : entry))
        );

        const { data: urlData } = supabase.storage
          .from('comics')
          .getPublicUrl(storagePath);

        const publicUrl = urlData?.publicUrl;
        if (!publicUrl) {
          throw new Error('Không lấy được public URL từ Supabase Storage.');
        }

        const { data: existingPage, error: lookupError } = await supabase
          .from('pages')
          .select('id')
          .eq('chapter_id', activeChapter.id)
          .eq('page_number', item.pageNumber)
          .maybeSingle();

        if (lookupError) throw lookupError;

        if (existingPage?.id) {
          const { error: updateError } = await supabase
            .from('pages')
            .update({ image_url: publicUrl })
            .eq('id', existingPage.id);
          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase.from('pages').insert({
            chapter_id: activeChapter.id,
            page_number: item.pageNumber,
            image_url: publicUrl,
          });
          if (insertError) throw insertError;
        }

        successCount += 1;
        setUploadItems((prev) =>
          prev.map((entry, idx) =>
            idx === i ? { ...entry, status: 'success', progress: 100 } : entry
          )
        );
      } catch (err) {
        errorCount += 1;
        setUploadItems((prev) =>
          prev.map((entry, idx) =>
            idx === i
              ? {
                  ...entry,
                  status: 'error',
                  progress: 0,
                  errorMessage: err?.message || 'Lỗi tải ảnh lên',
                }
              : entry
          )
        );
      }
    }

    setUploading(false);
    setUploadSummary({
      type: errorCount === 0 ? 'success' : 'error',
      message:
        errorCount === 0
          ? `Tải lên thành công ${successCount}/${uploadItems.length} trang!`
          : `Hoàn tất với ${successCount} trang thành công và ${errorCount} trang lỗi.`,
    });

    if (successCount > 0) {
      await loadPages(activeChapter.id);
    }
  }

  const selectedComic = comics.find((c) => String(c.id) === String(selectedComicId));
  const selectedChapter = chapters.find((ch) => String(ch.id) === String(selectedChapterId));
  const selectedStep = processSteps.find((s) => String(s.id) === String(selectedStepId));

  return (
    <div className="flex-1 bg-[#FAF8F5] text-[#2D2A26] dark:bg-[#141413] dark:text-[#F2EFE9]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#EAE6DF] bg-[#FFFFFF]/90 backdrop-blur-md dark:border-[#2C2A27] dark:bg-[#1C1B19]/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D17A5C] text-sm font-bold text-white">
              A
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                Quản trị truyện · ComicsAI
              </h1>
              {session?.user?.email && (
                <p className="text-xs text-[#6E6A63] dark:text-[#A8A298]">
                  {session.user.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToReader}
              className="rounded-lg border border-[#EAE6DF] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F] dark:text-[#F2EFE9]"
            >
              Quay về trang đọc
            </button>

            {session && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-[#2D2A26] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#D17A5C] dark:bg-[#F2EFE9] dark:text-[#141413] dark:hover:bg-[#D17A5C] dark:hover:text-white"
              >
                Đăng xuất
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {!supabase ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
            <h2 className="text-lg font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
              Chưa cấu hình Supabase
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6E6A63] dark:text-[#A8A298]">
              Vui lòng thiết lập <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 text-xs dark:bg-[#24221F]">VITE_SUPABASE_URL</code> và{' '}
              <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 text-xs dark:bg-[#24221F]">VITE_SUPABASE_ANON_KEY</code> trong file{' '}
              <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 text-xs dark:bg-[#24221F]">.env</code> để sử dụng trang quản trị.
            </p>
          </div>
        ) : authLoading ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-8 text-center text-sm text-[#6E6A63] shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
            Đang kiểm tra phiên đăng nhập...
          </div>
        ) : !session ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm sm:p-8 dark:border-[#2C2A27] dark:bg-[#1C1B19]">
            <h2 className="text-xl font-bold tracking-tight">Đăng nhập quản trị</h2>
            <p className="mt-1.5 text-sm text-[#6E6A63] dark:text-[#A8A298]">
              Sử dụng tài khoản Supabase Auth để quản lý truyện và tải ảnh trang.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                />
              </div>

              {loginError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginSubmitting}
                className="w-full rounded-xl bg-[#D17A5C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B9684C] disabled:opacity-60"
              >
                {loginSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step 1: Comic Selection & Creation */}
            <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">1. Chọn hoặc tạo truyện</h2>
                {selectedComic && (
                  <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#D17A5C] dark:bg-[#24221F]">
                    Đang chọn: {selectedComic.title} ({selectedComic.slug})
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                    Chọn truyện hiện có
                  </label>
                  <select
                    value={selectedComicId}
                    onChange={(e) => setSelectedComicId(e.target.value)}
                    className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                  >
                    <option value="">-- Chọn truyện --</option>
                    {comics.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.slug})
                      </option>
                    ))}
                  </select>

                  {selectedComic && (
                    <form
                      onSubmit={handleUpdateComic}
                      className="mt-4 space-y-3 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 dark:border-[#2C2A27] dark:bg-[#24221F]"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A298]">
                        Chỉnh sửa truyện đang chọn
                      </p>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                          Slug (chỉ đọc)
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={selectedComic.slug || ''}
                          className="w-full cursor-not-allowed rounded-xl border border-[#EAE6DF] bg-[#F1ECE4] px-3 py-2 text-sm text-[#6E6A63] opacity-80 outline-none dark:border-[#2C2A27] dark:bg-[#1C1B19] dark:text-[#A8A298]"
                        />
                        <p className="mt-1 text-[11px] text-[#6E6A63] dark:text-[#A8A298]">
                          Giữ nguyên slug để không hỏng đường dẫn ảnh trên Storage
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                            Tên truyện
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Tên truyện (title)"
                            value={editComicForm.title}
                            onChange={(e) =>
                              setEditComicForm((prev) => ({ ...prev, title: e.target.value }))
                            }
                            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                            Tác giả
                          </label>
                          <input
                            type="text"
                            placeholder="Tác giả (author)"
                            value={editComicForm.author}
                            onChange={(e) =>
                              setEditComicForm((prev) => ({ ...prev, author: e.target.value }))
                            }
                            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                          Mô tả ngắn
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Mô tả ngắn (description)"
                          value={editComicForm.description}
                          onChange={(e) =>
                            setEditComicForm((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={comicEditSaving || comicDeleting}
                          className="rounded-xl bg-[#2D2A26] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D17A5C] disabled:opacity-60 dark:bg-[#F2EFE9] dark:text-[#141413] dark:hover:bg-[#D17A5C] dark:hover:text-white"
                        >
                          {comicEditSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>

                        <button
                          type="button"
                          disabled={comicDeleting || comicEditSaving}
                          onClick={() => setComicDeleteTarget(selectedComic)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-60 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>{comicDeleting ? 'Đang xóa...' : 'Xóa truyện'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <form onSubmit={handleCreateComic} className="space-y-3 border-t border-[#EAE6DF] pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0 dark:border-[#2C2A27]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A298]">
                    Hoặc tạo truyện mới
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Tên truyện (title)"
                      value={comicForm.title}
                      onChange={(e) => {
                        const nextTitle = e.target.value;
                        setComicForm((prev) => ({
                          ...prev,
                          title: nextTitle,
                          slug: slugTouched ? prev.slug : slugify(nextTitle),
                        }));
                      }}
                      className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Slug (vd: hanh-trinh-moi)"
                      value={comicForm.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setComicForm((prev) => ({ ...prev, slug: e.target.value }));
                      }}
                      className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Tác giả (author)"
                    value={comicForm.author}
                    onChange={(e) =>
                      setComicForm((prev) => ({ ...prev, author: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                  />
                  <textarea
                    rows={2}
                    placeholder="Mô tả ngắn (description)"
                    value={comicForm.description}
                    onChange={(e) =>
                      setComicForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                  />
                  <button
                    type="submit"
                    disabled={comicSaving}
                    className="rounded-xl bg-[#D17A5C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B9684C] disabled:opacity-60"
                  >
                    {comicSaving ? 'Đang tạo...' : '+ Tạo truyện mới'}
                  </button>
                </form>
              </div>

              {comicNotice && (
                <div
                  className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs ${
                    comicNotice.type === 'success'
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                  }`}
                >
                  {comicNotice.message}
                </div>
              )}
            </section>

            {/* Step 2: Chapter Selection & Creation */}
            <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">2. Chọn hoặc tạo chương</h2>
                {selectedChapter && (
                  <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#D17A5C] dark:bg-[#24221F]">
                    Chương {selectedChapter.chapter_number}: {selectedChapter.title}
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                    Chọn chương của truyện đang chọn
                  </label>
                  <select
                    disabled={!selectedComicId}
                    value={selectedChapterId}
                    onChange={(e) => setSelectedChapterId(e.target.value)}
                    className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#D17A5C] disabled:opacity-50 dark:border-[#2C2A27] dark:bg-[#24221F]"
                  >
                    <option value="">-- Chọn chương --</option>
                    {chapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Chương {ch.chapter_number}: {ch.title}
                      </option>
                    ))}
                  </select>

                  {selectedChapter && (
                    <form
                      onSubmit={handleUpdateChapterTitle}
                      className="mt-4 space-y-3 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 dark:border-[#2C2A27] dark:bg-[#24221F]"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A298]">
                        Sửa tiêu đề Chương {selectedChapter.chapter_number}
                      </p>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          placeholder="Tiêu đề chương"
                          value={editChapterTitle}
                          onChange={(e) => setEditChapterTitle(e.target.value)}
                          className="flex-1 rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                        />
                        <button
                          type="submit"
                          disabled={chapterEditSaving}
                          className="shrink-0 rounded-xl bg-[#2D2A26] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#D17A5C] disabled:opacity-60 dark:bg-[#F2EFE9] dark:text-[#141413] dark:hover:bg-[#D17A5C] dark:hover:text-white"
                        >
                          {chapterEditSaving ? 'Đang lưu...' : 'Lưu tiêu đề'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <form onSubmit={handleCreateChapter} className="space-y-3 border-t border-[#EAE6DF] pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0 dark:border-[#2C2A27]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A298]">
                    Hoặc tạo chương mới
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="number"
                      min={1}
                      required
                      placeholder="Số chương"
                      value={chapterForm.chapter_number}
                      onChange={(e) =>
                        setChapterForm((prev) => ({
                          ...prev,
                          chapter_number: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                    />
                    <input
                      type="text"
                      placeholder="Tiêu đề chương"
                      value={chapterForm.title}
                      onChange={(e) =>
                        setChapterForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      className="sm:col-span-2 w-full rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#24221F]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={chapterSaving || !selectedComicId}
                    className="rounded-xl bg-[#D17A5C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B9684C] disabled:opacity-60"
                  >
                    {chapterSaving ? 'Đang tạo...' : '+ Tạo chương mới'}
                  </button>
                </form>
              </div>

              {chapterNotice && (
                <div
                  className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs ${
                    chapterNotice.type === 'success'
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                  }`}
                >
                  {chapterNotice.message}
                </div>
              )}
            </section>

            {/* Step 3: Batch Page Upload */}
            <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">3. Tải lên ảnh các trang truyện</h2>
                  <p className="mt-1 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                    Ảnh được tự động sắp xếp theo tên file và lưu tại{' '}
                    <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 dark:bg-[#24221F]">
                      {selectedComic?.slug || '{comic_slug}'}/{selectedChapter?.chapter_number ?? '{chapter_number}'}/001.webp
                    </code>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={uploading || uploadItems.length === 0 || !selectedComic || !selectedChapter}
                  onClick={handleUploadAll}
                  className="rounded-xl bg-[#D17A5C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#B9684C] disabled:opacity-50"
                >
                  {uploading ? 'Đang tải lên...' : `Tải lên ${uploadItems.length || ''} ảnh`}
                </button>
              </div>

              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8D0C5] bg-[#FAF8F5] px-6 py-8 text-center transition hover:border-[#D17A5C] dark:border-[#34312D] dark:bg-[#24221F]">
                <span className="text-sm font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
                  Chọn nhiều file ảnh cùng lúc
                </span>
                <span className="mt-1 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                  Hỗ trợ WebP, PNG, JPG... (sẽ giữ nguyên thứ tự theo tên file)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>

              {uploadSummary && (
                <div
                  className={`mt-4 rounded-xl px-4 py-3 text-xs font-medium ${
                    uploadSummary.type === 'success'
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                  }`}
                >
                  {uploadSummary.message}
                </div>
              )}

              {uploadItems.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  {uploadItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-3 dark:border-[#2C2A27] dark:bg-[#24221F]"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0 flex-1">
                          <span className="mr-2 inline-block rounded bg-[#FFFFFF] px-2 py-0.5 font-semibold text-[#D17A5C] dark:bg-[#1C1B19]">
                            Trang {String(item.pageNumber).padStart(3, '0')}
                          </span>
                          <span className="truncate font-medium">{item.file.name}</span>
                          <span className="ml-2 text-[#6E6A63] dark:text-[#A8A298]">
                            ({formatFileSize(item.file.size)})
                          </span>
                        </div>

                        <span
                          className={`shrink-0 font-semibold ${
                            item.status === 'success'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.status === 'error'
                              ? 'text-red-600 dark:text-red-400'
                              : item.status === 'uploading'
                              ? 'text-[#D17A5C]'
                              : 'text-[#6E6A63] dark:text-[#A8A298]'
                          }`}
                        >
                          {item.status === 'pending' && 'Chờ tải lên'}
                          {item.status === 'uploading' && 'Đang tải...'}
                          {item.status === 'success' && 'Thành công'}
                          {item.status === 'error' && 'Lỗi'}
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE6DF] dark:bg-[#2C2A27]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            item.status === 'error'
                              ? 'bg-red-500'
                              : item.status === 'success'
                              ? 'bg-emerald-500'
                              : 'bg-[#D17A5C]'
                          }`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>

                      {item.errorMessage && (
                        <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400">
                          {item.errorMessage}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {selectedChapter && (
                <div className="mt-6 border-t border-[#EAE6DF] pt-6 dark:border-[#2C2A27]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">Danh sách trang hiện có</h3>
                      {pages.length > 1 && (
                        <p className="mt-0.5 text-[11px] text-[#6E6A63] dark:text-[#A8A298]">
                          Kéo thả ảnh hoặc dùng nút ← / → để sắp xếp lại thứ tự trang
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-[#6E6A63] dark:text-[#A8A298]">
                        {pages.length} trang
                      </span>
                      {pages.length > 1 && (
                        <button
                          type="button"
                          disabled={!pagesOrderDirty || pagesOrderSaving}
                          onClick={handleSavePagesOrder}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            pagesOrderDirty
                              ? 'bg-[#D17A5C] text-white hover:bg-[#B9684C]'
                              : 'border border-[#EAE6DF] bg-[#FAF8F5] text-[#6E6A63] dark:border-[#2C2A27] dark:bg-[#24221F] dark:text-[#A8A298]'
                          }`}
                        >
                          {pagesOrderSaving ? 'Đang lưu...' : 'Lưu thứ tự'}
                        </button>
                      )}
                    </div>
                  </div>

                  {pagesOrderNotice && (
                    <div
                      className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs ${
                        pagesOrderNotice.type === 'success'
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                      }`}
                    >
                      {pagesOrderNotice.message}
                    </div>
                  )}

                  {pagesLoading ? (
                    <p className="mt-3 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                      Đang tải danh sách trang...
                    </p>
                  ) : pagesError ? (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                      {pagesError}
                    </div>
                  ) : pages.length === 0 ? (
                    <p className="mt-3 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                      Chương này chưa có trang nào. Hãy tải ảnh lên ở phía trên.
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {pages.map((page, idx) => {
                        const replaceState = pageReplaceStatus[page.id];
                        const isReplacing = replaceState?.status === 'uploading';
                        const isDragging = draggedPageIndex === idx;
                        const isDragOver =
                          dragOverPageIndex === idx && draggedPageIndex !== idx;

                        return (
                          <div
                            key={page.id}
                            draggable={!pagesOrderSaving}
                            onDragStart={(e) => {
                              if (pagesOrderSaving) return;
                              setDraggedPageIndex(idx);
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', String(idx));
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (pagesOrderSaving) return;
                              e.dataTransfer.dropEffect = 'move';
                              if (dragOverPageIndex !== idx) {
                                setDragOverPageIndex(idx);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverPageIndex === idx) {
                                setDragOverPageIndex(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const rawFrom = e.dataTransfer.getData('text/plain');
                              const fromIdx =
                                draggedPageIndex !== null
                                  ? draggedPageIndex
                                  : Number(rawFrom);
                              setDraggedPageIndex(null);
                              setDragOverPageIndex(null);
                              if (
                                !pagesOrderSaving &&
                                Number.isInteger(fromIdx) &&
                                fromIdx !== idx
                              ) {
                                movePageItem(fromIdx, idx);
                              }
                            }}
                            onDragEnd={() => {
                              setDraggedPageIndex(null);
                              setDragOverPageIndex(null);
                            }}
                            className={`flex select-none flex-col overflow-hidden rounded-xl border bg-[#FAF8F5] p-2.5 transition dark:bg-[#24221F] ${
                              pagesOrderSaving
                                ? 'border-[#EAE6DF] dark:border-[#2C2A27]'
                                : 'cursor-grab active:cursor-grabbing'
                            } ${
                              isDragOver
                                ? 'border-[#D17A5C] ring-2 ring-[#D17A5C]/60'
                                : 'border-[#EAE6DF] dark:border-[#2C2A27]'
                            } ${isDragging ? 'opacity-50' : ''}`}
                          >
                            <div className="pointer-events-none relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#EAE6DF] dark:bg-[#1C1B19]">
                              <SmartImage
                                src={page.image_url}
                                alt={`Trang ${page.page_number}`}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                                Trang {idx + 1}
                              </span>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-1.5">
                              <span className="text-xs font-semibold text-[#2D2A26] dark:text-[#F2EFE9]">
                                Trang {page.page_number}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="Đẩy lên trước"
                                  aria-label={`Đẩy Trang ${idx + 1} lên trước`}
                                  disabled={pagesOrderSaving || idx === 0}
                                  onClick={() => movePageItem(idx, idx - 1)}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EAE6DF] bg-[#FFFFFF] text-xs font-bold text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C2A27] dark:bg-[#1C1B19] dark:text-[#F2EFE9]"
                                >
                                  ←
                                </button>
                                <button
                                  type="button"
                                  title="Đẩy ra sau"
                                  aria-label={`Đẩy Trang ${idx + 1} ra sau`}
                                  disabled={pagesOrderSaving || idx === pages.length - 1}
                                  onClick={() => movePageItem(idx, idx + 1)}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EAE6DF] bg-[#FFFFFF] text-xs font-bold text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C2A27] dark:bg-[#1C1B19] dark:text-[#F2EFE9]"
                                >
                                  →
                                </button>
                              </div>
                            </div>

                            <div className="mt-2 flex items-center justify-end">
                              <label
                                className={`w-full cursor-pointer rounded-lg border border-[#EAE6DF] bg-[#FFFFFF] px-2.5 py-1 text-center text-[11px] font-medium text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19] dark:text-[#F2EFE9] ${
                                  isReplacing ? 'pointer-events-none opacity-60' : ''
                                }`}
                              >
                                {isReplacing ? 'Đang tải...' : 'Thay ảnh'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={isReplacing}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    if (file) {
                                      handleReplacePageImage(page, file);
                                    }
                                  }}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {replaceState?.message && (
                              <p
                                className={`mt-2 text-[11px] leading-snug ${
                                  replaceState.status === 'success'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : replaceState.status === 'warning'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : replaceState.status === 'error'
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-[#D17A5C]'
                                }`}
                              >
                                {replaceState.message}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 4: Timeline Management (Quá trình làm AI) */}
            <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">
                    4. Quản lý Timeline (Quá trình làm AI)
                  </h2>
                  <p className="mt-1 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                    Chỉnh sửa nội dung 4 mốc quy trình và tải ảnh hậu trường lên{' '}
                    <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 dark:bg-[#24221F]">
                      process/step-{selectedStep?.step_number ?? '{step_number}'}/
                    </code>
                  </p>
                </div>

                {selectedStep && (
                  <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#D17A5C] dark:bg-[#24221F]">
                    Mốc {selectedStep.step_number}: {selectedStep.title}
                  </span>
                )}
              </div>

              {processLoading ? (
                <p className="mt-4 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                  Đang tải danh sách mốc Timeline...
                </p>
              ) : processSteps.length === 0 ? (
                <p className="mt-4 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                  Chưa có dữ liệu trong bảng{' '}
                  <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 dark:bg-[#24221F]">
                    process_steps
                  </code>
                  .
                </p>
              ) : (
                <div className="mt-4 space-y-5">
                  {/* Step Selector */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {processSteps.map((step) => {
                      const isSelected =
                        String(step.id) === String(selectedStepId);
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => {
                            setSelectedStepId(String(step.id));
                            setProcessNotice(null);
                            setProcessOrderDirty(false);
                            setDraggedProcessImageIndex(null);
                            setDragOverProcessImageIndex(null);
                          }}
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                            isSelected
                              ? 'border-[#D17A5C] bg-[#D17A5C] text-white shadow-sm'
                              : 'border-[#EAE6DF] bg-[#FAF8F5] text-[#2D2A26] hover:border-[#D17A5C]/60 dark:border-[#2C2A27] dark:bg-[#24221F] dark:text-[#F2EFE9]'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-bold uppercase tracking-wider ${
                              isSelected
                                ? 'text-white/90'
                                : 'text-[#D17A5C]'
                            }`}
                          >
                            Mốc {step.step_number}
                          </span>
                          <span className="mt-0.5 line-clamp-1 text-xs font-semibold">
                            {step.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedStep && (
                    <div className="grid gap-6 lg:grid-cols-2">
                      {/* Edit text fields */}
                      <form
                        onSubmit={handleSaveProcessStep}
                        className="space-y-3 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 dark:border-[#2C2A27] dark:bg-[#24221F]"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A298]">
                          Nội dung Mốc {selectedStep.step_number}
                        </p>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                            Tiêu đề (title)
                          </label>
                          <input
                            type="text"
                            required
                            value={processForm.title}
                            onChange={(e) =>
                              setProcessForm((prev) => ({
                                ...prev,
                                title: e.target.value,
                              }))
                            }
                            placeholder="Tiêu đề mốc"
                            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                            Tóm tắt ngắn (summary)
                          </label>
                          <input
                            type="text"
                            value={processForm.summary}
                            onChange={(e) =>
                              setProcessForm((prev) => ({
                                ...prev,
                                summary: e.target.value,
                              }))
                            }
                            placeholder="Tóm tắt ngắn hiển thị đầu mốc"
                            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                            Nội dung chi tiết (content)
                          </label>
                          <textarea
                            rows={5}
                            value={processForm.content}
                            onChange={(e) =>
                              setProcessForm((prev) => ({
                                ...prev,
                                content: e.target.value,
                              }))
                            }
                            placeholder="Mô tả chi tiết quá trình thực hiện (hỗ trợ xuống dòng)"
                            className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={processSaving}
                          className="rounded-xl bg-[#D17A5C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B9684C] disabled:opacity-60"
                        >
                          {processSaving ? 'Đang lưu...' : 'Lưu mốc'}
                        </button>
                      </form>

                      {/* Upload & manage images */}
                      <div className="space-y-4 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 dark:border-[#2C2A27] dark:bg-[#24221F]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63] dark:text-[#A8A298]">
                              Ảnh hậu trường ({selectedStep.images?.length || 0})
                            </p>
                            {(selectedStep.images?.length || 0) > 1 && (
                              <p className="mt-0.5 text-[11px] text-[#6E6A63] dark:text-[#A8A298]">
                                Kéo thả ảnh hoặc bấm ← / → để đổi thứ tự
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {(selectedStep.images?.length || 0) > 1 && (
                              <button
                                type="button"
                                disabled={
                                  !processOrderDirty ||
                                  processOrderSaving ||
                                  processUploading ||
                                  Boolean(processDeletingUrl)
                                }
                                onClick={handleSaveProcessImagesOrder}
                                className={`rounded-xl px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                  processOrderDirty
                                    ? 'bg-[#D17A5C] text-white hover:bg-[#B9684C]'
                                    : 'border border-[#EAE6DF] bg-[#FFFFFF] text-[#6E6A63] dark:border-[#2C2A27] dark:bg-[#1C1B19] dark:text-[#A8A298]'
                                }`}
                              >
                                {processOrderSaving ? 'Đang lưu...' : 'Lưu thứ tự'}
                              </button>
                            )}

                            <label
                              className={`cursor-pointer rounded-xl bg-[#2D2A26] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#D17A5C] dark:bg-[#F2EFE9] dark:text-[#141413] dark:hover:bg-[#D17A5C] dark:hover:text-white ${
                                processUploading || processOrderSaving
                                  ? 'pointer-events-none opacity-60'
                                  : ''
                              }`}
                            >
                              {processUploading ? 'Đang tải lên...' : '+ Tải ảnh lên'}
                              <input
                                type="file"
                                multiple
                                accept="image/*"
                                disabled={processUploading || processOrderSaving}
                                onChange={handleUploadProcessImages}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>

                        {!selectedStep.images ||
                        selectedStep.images.length === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D0C5] bg-[#FFFFFF]/60 px-4 py-8 text-center dark:border-[#34312D] dark:bg-[#1C1B19]/60">
                            <p className="text-xs text-[#6E6A63] dark:text-[#A8A298]">
                              Chưa có ảnh nào cho Mốc {selectedStep.step_number}.
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {selectedStep.images.map((url, idx) => {
                              const isDeletingThis = processDeletingUrl === url;
                              const isBusy =
                                processOrderSaving ||
                                processUploading ||
                                Boolean(processDeletingUrl);
                              const isDragging = draggedProcessImageIndex === idx;
                              const isDragOver =
                                dragOverProcessImageIndex === idx &&
                                draggedProcessImageIndex !== idx;

                              return (
                                <div
                                  key={`${url}-${idx}`}
                                  draggable={!isBusy}
                                  onDragStart={(e) => {
                                    if (isBusy) return;
                                    setDraggedProcessImageIndex(idx);
                                    e.dataTransfer.effectAllowed = 'move';
                                    e.dataTransfer.setData('text/plain', String(idx));
                                  }}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    if (isBusy) return;
                                    e.dataTransfer.dropEffect = 'move';
                                    if (dragOverProcessImageIndex !== idx) {
                                      setDragOverProcessImageIndex(idx);
                                    }
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverProcessImageIndex === idx) {
                                      setDragOverProcessImageIndex(null);
                                    }
                                  }}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    const rawFrom = e.dataTransfer.getData('text/plain');
                                    const fromIdx =
                                      draggedProcessImageIndex !== null
                                        ? draggedProcessImageIndex
                                        : Number(rawFrom);
                                    setDraggedProcessImageIndex(null);
                                    setDragOverProcessImageIndex(null);
                                    if (
                                      !isBusy &&
                                      Number.isInteger(fromIdx) &&
                                      fromIdx !== idx
                                    ) {
                                      moveProcessImage(fromIdx, idx);
                                    }
                                  }}
                                  onDragEnd={() => {
                                    setDraggedProcessImageIndex(null);
                                    setDragOverProcessImageIndex(null);
                                  }}
                                  className={`flex select-none flex-col overflow-hidden rounded-xl border bg-[#FFFFFF] p-2 transition dark:bg-[#1C1B19] ${
                                    isBusy
                                      ? 'border-[#EAE6DF] dark:border-[#2C2A27]'
                                      : 'cursor-grab active:cursor-grabbing'
                                  } ${
                                    isDragOver
                                      ? 'border-[#D17A5C] ring-2 ring-[#D17A5C]/60'
                                      : 'border-[#EAE6DF] dark:border-[#2C2A27]'
                                  } ${isDragging ? 'opacity-50' : ''}`}
                                >
                                  <div className="pointer-events-none relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#EAE6DF] dark:bg-[#24221F]">
                                    <SmartImage
                                      src={url}
                                      alt={`Mốc ${selectedStep.step_number} - Ảnh ${idx + 1}`}
                                      loading="lazy"
                                      className="h-full w-full object-cover"
                                    />
                                    <span className="absolute left-1.5 top-1.5 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                                      Ảnh {idx + 1}
                                    </span>
                                  </div>

                                  <div className="mt-2 flex items-center justify-between gap-1">
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        title="Đẩy lên trước"
                                        aria-label={`Đẩy Ảnh ${idx + 1} lên trước`}
                                        disabled={isBusy || idx === 0}
                                        onClick={() => moveProcessImage(idx, idx - 1)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EAE6DF] bg-[#FAF8F5] text-xs font-bold text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C2A27] dark:bg-[#24221F] dark:text-[#F2EFE9]"
                                      >
                                        ←
                                      </button>
                                      <button
                                        type="button"
                                        title="Đẩy ra sau"
                                        aria-label={`Đẩy Ảnh ${idx + 1} ra sau`}
                                        disabled={
                                          isBusy ||
                                          idx === selectedStep.images.length - 1
                                        }
                                        onClick={() => moveProcessImage(idx, idx + 1)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EAE6DF] bg-[#FAF8F5] text-xs font-bold text-[#2D2A26] transition hover:border-[#D17A5C] hover:text-[#D17A5C] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2C2A27] dark:bg-[#24221F] dark:text-[#F2EFE9]"
                                      >
                                        →
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      disabled={isDeletingThis || isBusy}
                                      onClick={() => handleDeleteProcessImage(url)}
                                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                                    >
                                      <Trash2 className="h-3 w-3" strokeWidth={2} />
                                      <span>
                                        {isDeletingThis ? 'Đang xóa...' : 'Xóa'}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {processNotice && (
                <div
                  className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs ${
                    processNotice.type === 'success'
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                  }`}
                >
                  {processNotice.message}
                </div>
              )}
            </section>

            {/* Step 5: AI Tools Management (1. Công cụ AI đã sử dụng) */}
            <section className="rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#2C2A27] dark:bg-[#1C1B19]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">
                    5. Quản lý Công cụ AI đã sử dụng
                  </h2>
                  <p className="mt-1 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                    Chỉnh sửa trực tiếp 3 ô công cụ hiển thị ở mục &quot;1. Công cụ AI đã sử dụng&quot; trong bảng{' '}
                    <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 dark:bg-[#24221F]">
                      ai_tools
                    </code>
                    .
                  </p>
                </div>
              </div>

              {aiToolsNotice && (
                <div
                  className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    aiToolsNotice.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                  }`}
                >
                  {aiToolsNotice.message}
                </div>
              )}

              {aiToolsLoading ? (
                <p className="mt-4 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                  Đang tải danh sách Công cụ AI...
                </p>
              ) : aiTools.length === 0 ? (
                <p className="mt-4 text-xs text-[#6E6A63] dark:text-[#A8A298]">
                  Chưa có dữ liệu trong bảng{' '}
                  <code className="rounded bg-[#FAF8F5] px-1.5 py-0.5 dark:bg-[#24221F]">
                    ai_tools
                  </code>
                  .
                </p>
              ) : (
                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                  {aiTools.map((tool, index) => {
                    const isSaving = String(aiToolSavingId) === String(tool.id);
                    return (
                      <div
                        key={tool.id}
                        className="flex flex-col justify-between space-y-3 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] p-4 dark:border-[#2C2A27] dark:bg-[#24221F]"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#D17A5C]">
                              Ô {tool.sort_order ?? index + 1}
                            </span>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                              Tên công cụ (name)
                            </label>
                            <input
                              type="text"
                              value={tool.name || ''}
                              onChange={(e) =>
                                handleAiToolFieldChange(
                                  tool.id,
                                  'name',
                                  e.target.value
                                )
                              }
                              placeholder="Ví dụ: Gemini"
                              className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                              Dòng mô tả ngắn dưới tên (short_desc)
                            </label>
                            <input
                              type="text"
                              value={tool.short_desc || ''}
                              onChange={(e) =>
                                handleAiToolFieldChange(
                                  tool.id,
                                  'short_desc',
                                  e.target.value
                                )
                              }
                              placeholder="Ví dụ: Lên ý tưởng và cốt truyện."
                              className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-medium text-[#6E6A63] dark:text-[#A8A298]">
                              Mô tả chi tiết (detail)
                            </label>
                            <textarea
                              rows={4}
                              value={tool.detail || ''}
                              onChange={(e) =>
                                handleAiToolFieldChange(
                                  tool.id,
                                  'detail',
                                  e.target.value
                                )
                              }
                              placeholder="Mô tả chi tiết hiển thị ở khung bên dưới khi bấm chọn"
                              className="w-full rounded-xl border border-[#EAE6DF] bg-[#FFFFFF] px-3 py-2 text-sm outline-none focus:border-[#D17A5C] dark:border-[#2C2A27] dark:bg-[#1C1B19]"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSaveAiTool(tool)}
                          className="w-full rounded-xl bg-[#D17A5C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#B9684C] disabled:opacity-60"
                        >
                          {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {comicDeleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-comic-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EAE6DF] bg-[#FFFFFF] p-6 shadow-xl dark:border-[#2C2A27] dark:bg-[#1C1B19]">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                <Trash2 className="h-5 w-5" strokeWidth={2} />
              </span>
              <div>
                <h3
                  id="delete-comic-dialog-title"
                  className="text-base font-bold text-[#2D2A26] dark:text-[#F2EFE9]"
                >
                  Xác nhận xóa truyện
                </h3>
                <p className="mt-1 text-xs font-medium text-[#D17A5C]">
                  {comicDeleteTarget.title} ({comicDeleteTarget.slug})
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#6E6A63] dark:text-[#A8A298]">
              Xóa truyện này sẽ xóa toàn bộ chương/trang và tất cả ảnh liên quan trên Supabase. Hành động này không thể hoàn tác.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={comicDeleting}
                onClick={() => setComicDeleteTarget(null)}
                className="rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#2D2A26] transition hover:border-[#D17A5C] disabled:opacity-60 dark:border-[#2C2A27] dark:bg-[#24221F] dark:text-[#F2EFE9]"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={comicDeleting}
                onClick={handleDeleteComic}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60 dark:bg-red-600 dark:hover:bg-red-500"
              >
                {comicDeleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
