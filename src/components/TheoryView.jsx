import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Compass,
  FileText,
  Layers,
  ListTree,
  Play,
  Quote,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { allTheoryChapters, allTheorySections } from '../data/theory';
import { allQuestions } from '../data';

const CHAPTER_ACCENT = {
  1: {
    pill: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    border: 'border-rose-200 dark:border-rose-900/60',
    bar: 'from-rose-600 to-red-500',
    activeItem:
      'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/80',
  },
  2: {
    pill: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-900/60',
    bar: 'from-amber-500 to-orange-500',
    activeItem:
      'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/80',
  },
  3: {
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-900/60',
    bar: 'from-emerald-600 to-teal-500',
    activeItem:
      'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/80',
  },
};

function normalizeVi(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightPlain(text, query) {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return text;

  try {
    const regex = new RegExp(`(${escapeRegExp(trimmed)})`, 'gi');
    const parts = text.split(regex);
    if (parts.length === 1) return text;
    return parts.map((part, idx) =>
      idx % 2 === 1 ? (
        <mark
          key={idx}
          className="rounded bg-amber-200/90 px-0.5 text-stone-900 dark:bg-amber-500/35 dark:text-amber-100"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  } catch {
    return text;
  }
}

/**
 * Render an toàn văn bản có **in đậm** và *in nghiêng* (không dùng dangerouslySetInnerHTML)
 */
function RichText({ text, highlightQuery = '' }) {
  if (!text) return null;
  const tokens = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-stone-900 dark:text-white">
              {highlightPlain(token.slice(2, -2), highlightQuery)}
            </strong>
          );
        }
        if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
          return (
            <em key={idx} className="italic text-stone-700 dark:text-slate-200">
              {highlightPlain(token.slice(1, -1), highlightQuery)}
            </em>
          );
        }
        return <React.Fragment key={idx}>{highlightPlain(token, highlightQuery)}</React.Fragment>;
      })}
    </>
  );
}

/**
 * Trích xuất các cụm từ khóa cốt lõi được nhấn mạnh (**...**) cho chế độ Ôn cấp tốc
 */
function extractCoreKeywords(keyPoints = []) {
  const keywords = [];
  const seen = new Set();
  for (const kp of keyPoints) {
    const matches = kp.match(/\*\*([^*]+)\*\*/g) || [];
    for (const m of matches) {
      const clean = m.slice(2, -2).replace(/:$/, '').trim();
      const norm = normalizeVi(clean);
      if (clean && !seen.has(norm)) {
        seen.add(norm);
        keywords.push(clean);
      }
    }
  }
  return keywords;
}

function topicMatchesQuery(topic, normQuery) {
  if (!normQuery) return true;
  const haystack = [
    topic.heading,
    topic.timeline,
    ...(topic.keyPoints || []),
    ...(topic.quotes || []),
    ...(topic.examTips || []),
  ]
    .map(normalizeVi)
    .join(' ');
  return haystack.includes(normQuery);
}

export default function TheoryView({
  initialChapter = null,
  onClearInitialChapter,
  masteredTheorySections = [],
  onToggleTheoryMastered,
  onPracticeSelection,
}) {
  const masteredSet = useMemo(() => new Set(masteredTheorySections), [masteredTheorySections]);

  // Đếm số câu hỏi trắc nghiệm theo từng sectionId và từng chương
  const quizCounts = useMemo(() => {
    const bySection = {};
    const byChapter = {};
    for (const q of allQuestions) {
      bySection[q.sectionId] = (bySection[q.sectionId] || 0) + 1;
      byChapter[q.chapter] = (byChapter[q.chapter] || 0) + 1;
    }
    return { bySection, byChapter };
  }, []);

  const [selectedSectionId, setSelectedSectionId] = useState(
    () => allTheorySections[0]?.sectionId || '1.1.1'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [quickReviewMode, setQuickReviewMode] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [showChapterOverview, setShowChapterOverview] = useState(false);
  const [showMajorSummary, setShowMajorSummary] = useState(true);

  const [expandedChapters, setExpandedChapters] = useState(
    () => new Set(allTheoryChapters.map((c) => c.chapter))
  );
  const [expandedMajors, setExpandedMajors] = useState(
    () =>
      new Set(allTheoryChapters.flatMap((c) => c.majorSections.map((m) => m.id)))
  );

  // Nếu điều hướng từ Dashboard "Ôn lý thuyết Chương X"
  useEffect(() => {
    if (initialChapter !== null) {
      const targetChap = allTheoryChapters.find((c) => c.chapter === initialChapter);
      if (targetChap) {
        const firstMajor = targetChap.majorSections[0];
        const firstSection = firstMajor?.sections[0];
        if (firstSection) {
          setSelectedSectionId(firstSection.sectionId);
        }
        setExpandedChapters((prev) => new Set([...prev, targetChap.chapter]));
        if (firstMajor) {
          setExpandedMajors((prev) => new Set([...prev, firstMajor.id]));
        }
        setShowChapterOverview(true);
      }
      if (onClearInitialChapter) onClearInitialChapter();
    }
  }, [initialChapter, onClearInitialChapter]);

  // Khóa cuộn nền khi mở drawer trên mobile
  useEffect(() => {
    if (!mobileTocOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileTocOpen]);

  const normQuery = useMemo(() => normalizeVi(searchQuery.trim()), [searchQuery]);

  // Lọc cây 3 tầng theo từ khóa tìm kiếm
  const filteredTree = useMemo(() => {
    if (!normQuery) {
      return allTheoryChapters.map((chap) => ({
        ...chap,
        majorSections: chap.majorSections.map((major) => ({
          ...major,
          sections: major.sections.map((sec) => ({
            ...sec,
            matchCount: 0,
          })),
        })),
      }));
    }

    const result = [];
    for (const chap of allTheoryChapters) {
      const chapMatches = normalizeVi(`${chap.title} ${chap.period}`).includes(normQuery);
      const matchedMajors = [];

      for (const major of chap.majorSections) {
        const majorMatches = normalizeVi(`${major.id} ${major.title} ${major.summary}`).includes(
          normQuery
        );
        const matchedSections = [];

        for (const sec of major.sections) {
          const secMetaMatches = normalizeVi(
            `${sec.sectionId} ${sec.sectionTitle} ${sec.summary}`
          ).includes(normQuery);
          const matchedTopicsCount = sec.topics.filter((t) =>
            topicMatchesQuery(t, normQuery)
          ).length;

          if (chapMatches || majorMatches || secMetaMatches || matchedTopicsCount > 0) {
            matchedSections.push({
              ...sec,
              matchCount: matchedTopicsCount || (secMetaMatches ? 1 : 0),
            });
          }
        }

        if (matchedSections.length > 0) {
          matchedMajors.push({
            ...major,
            sections: matchedSections,
          });
        }
      }

      if (matchedMajors.length > 0) {
        result.push({
          ...chap,
          majorSections: matchedMajors,
        });
      }
    }
    return result;
  }, [normQuery]);

  const totalMatchingSections = useMemo(
    () =>
      filteredTree.reduce(
        (sum, c) => sum + c.majorSections.reduce((mSum, m) => mSum + m.sections.length, 0),
        0
      ),
    [filteredTree]
  );

  // Tìm ngữ cảnh đầy đủ cho mục nhỏ đang chọn
  const currentContext = useMemo(() => {
    for (const chap of allTheoryChapters) {
      for (const major of chap.majorSections) {
        for (const sec of major.sections) {
          if (sec.sectionId === selectedSectionId) {
            return { chapter: chap, major, section: sec };
          }
        }
      }
    }
    const firstChap = allTheoryChapters[0];
    const firstMajor = firstChap.majorSections[0];
    return {
      chapter: firstChap,
      major: firstMajor,
      section: firstMajor.sections[0],
    };
  }, [selectedSectionId]);

  const { chapter: activeChapter, major: activeMajor, section: activeSection } = currentContext;
  const activeAccent = CHAPTER_ACCENT[activeChapter.chapter] || CHAPTER_ACCENT[1];
  const isCurrentMastered = masteredSet.has(activeSection.sectionId);

  // Điều hướng mục trước / mục sau
  const currentIndex = useMemo(
    () => allTheorySections.findIndex((s) => s.sectionId === activeSection.sectionId),
    [activeSection.sectionId]
  );
  const prevSection = currentIndex > 0 ? allTheorySections[currentIndex - 1] : null;
  const nextSection =
    currentIndex >= 0 && currentIndex < allTheorySections.length - 1
      ? allTheorySections[currentIndex + 1]
      : null;

  // Tổng số câu hỏi cho mục nhỏ / mục lớn / cả chương đang xem
  const sectionQuizCount = quizCounts.bySection[activeSection.sectionId] || 0;
  const majorSectionIds = useMemo(
    () => activeMajor.sections.map((s) => s.sectionId),
    [activeMajor]
  );
  const majorQuizCount = useMemo(
    () => majorSectionIds.reduce((sum, id) => sum + (quizCounts.bySection[id] || 0), 0),
    [majorSectionIds, quizCounts.bySection]
  );
  const chapterQuizCount = quizCounts.byChapter[activeChapter.chapter] || 0;

  // Thống kê tiến độ lý thuyết tổng thể
  const totalSections = allTheorySections.length;
  const masteredCount = allTheorySections.filter((s) => masteredSet.has(s.sectionId)).length;
  const overallTheoryPct =
    totalSections > 0 ? Math.round((masteredCount / totalSections) * 100) : 0;

  const toggleExpandChapter = (chapNum) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapNum)) next.delete(chapNum);
      else next.add(chapNum);
      return next;
    });
  };

  const toggleExpandMajor = (majorId) => {
    setExpandedMajors((prev) => {
      const next = new Set(prev);
      if (next.has(majorId)) next.delete(majorId);
      else next.add(majorId);
      return next;
    });
  };

  const handleSelectSection = (sectionId, chapNum, majorId) => {
    setSelectedSectionId(sectionId);
    if (chapNum) setExpandedChapters((prev) => new Set([...prev, chapNum]));
    if (majorId) setExpandedMajors((prev) => new Set([...prev, majorId]));
    setMobileTocOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeCurrentSection = () => {
    onPracticeSelection({
      chapter: activeChapter.chapter,
      sectionIds: [activeSection.sectionId],
      label: `Mục ${activeSection.sectionId} — ${activeSection.sectionTitle}`,
    });
  };

  const handlePracticeCurrentMajor = () => {
    onPracticeSelection({
      chapter: activeChapter.chapter,
      sectionIds: majorSectionIds,
      label: `Mục lớn ${activeMajor.id} — ${activeMajor.title}`,
    });
  };

  const handlePracticeCurrentChapter = () => {
    onPracticeSelection({
      chapter: activeChapter.chapter,
      sectionIds: null,
      label: `Toàn bộ Chương ${activeChapter.chapter}`,
    });
  };

  // Nội dung cây mục lục dùng chung cho Desktop Sidebar & Mobile Drawer
  const renderSidebarTree = () => (
    <div className="flex h-full min-h-0 flex-col">
      {/* Thanh tìm kiếm nhanh + Tiến độ lý thuyết cố định phía trên */}
      <div className="shrink-0 border-b border-stone-100 p-4 pb-3 dark:border-slate-800/80">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm văn kiện, năm, hội nghị, nhân vật..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-9 pr-8 text-xs font-medium text-stone-800 placeholder:text-stone-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/15 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-rose-500 dark:focus:bg-slate-900"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-stone-400 transition hover:bg-stone-200 hover:text-stone-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Mini thanh tiến độ học lý thuyết */}
        <div className="mt-3 rounded-xl bg-stone-50 px-3 py-2.5 dark:bg-slate-800/60">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-stone-600 dark:text-slate-300">Tiến độ lý thuyết</span>
            <span className="text-emerald-700 dark:text-emerald-400">
              {masteredCount}/{totalSections} mục ({overallTheoryPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
              style={{ width: `${overallTheoryPct}%` }}
            />
          </div>
        </div>

        {normQuery && (
          <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500 dark:text-slate-400">
            <span>
              Tìm thấy <strong className="text-rose-700 dark:text-rose-400">{totalMatchingSections}</strong> mục phù hợp
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="font-semibold text-rose-700 hover:underline dark:text-rose-400"
            >
              Xóa lọc
            </button>
          </div>
        )}
      </div>

      {/* Cây Accordion 3 cấp: cuộn độc lập mượt mà */}
      <div className="thin-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 py-3 pr-1.5">
        {filteredTree.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 px-4 py-8 text-center dark:border-slate-700">
            <Search className="mx-auto h-6 w-6 text-stone-400 dark:text-slate-500" />
            <p className="mt-2 text-xs font-medium text-stone-500 dark:text-slate-400">
              Không tìm thấy nội dung khớp với “{searchQuery}”.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-2.5 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Hiển thị toàn bộ mục lục
            </button>
          </div>
        ) : (
          filteredTree.map((chap) => {
            const accent = CHAPTER_ACCENT[chap.chapter] || CHAPTER_ACCENT[1];
            const isChapOpen = normQuery ? true : expandedChapters.has(chap.chapter);
            const allChapSecs = allTheoryChapters
              .find((c) => c.chapter === chap.chapter)
              ?.majorSections.flatMap((m) => m.sections) || [];
            const chapMastered = allChapSecs.filter((s) => masteredSet.has(s.sectionId)).length;

            return (
              <div
                key={chap.chapter}
                className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/70"
              >
                {/* Tầng 1: Chương */}
                <button
                  type="button"
                  onClick={() => toggleExpandChapter(chap.chapter)}
                  className="flex w-full items-center justify-between gap-2 bg-stone-50/80 px-3 py-2.5 text-left transition hover:bg-stone-100/80 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${accent.pill}`}>
                        Chương {chap.chapter}
                      </span>
                      <span className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                        {chap.period}
                      </span>
                      <span className="ml-auto text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        {chapMastered}/{allChapSecs.length}
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-1 text-xs font-bold text-stone-800 dark:text-slate-100">
                      {chap.title.replace(/^Chương \d+:\s*/, '')}
                    </div>
                  </div>
                  {isChapOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-stone-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
                  )}
                </button>

                {/* Tầng 2: Mục lớn */}
                {isChapOpen && (
                  <div className="divide-y divide-stone-100 dark:divide-slate-800/80">
                    {chap.majorSections.map((major) => {
                      const isMajorOpen = normQuery ? true : expandedMajors.has(major.id);
                      return (
                        <div key={major.id} className="px-2 py-1.5">
                          <button
                            type="button"
                            onClick={() => toggleExpandMajor(major.id)}
                            className="flex w-full items-start gap-1.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-stone-50 dark:hover:bg-slate-800/60"
                          >
                            {isMajorOpen ? (
                              <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
                            ) : (
                              <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
                            )}
                            <span className="text-[11px] leading-snug font-bold text-stone-700 dark:text-slate-300">
                              <span className="mr-1 text-rose-700 dark:text-rose-400">{major.id}.</span>
                              {major.title}
                            </span>
                          </button>

                          {/* Tầng 3: Mục nhỏ */}
                          {isMajorOpen && (
                            <div className="mt-1 space-y-1 pl-3">
                              {major.sections.map((sec) => {
                                const isActive = sec.sectionId === activeSection.sectionId;
                                const isDone = masteredSet.has(sec.sectionId);
                                const qCount = quizCounts.bySection[sec.sectionId] || 0;

                                return (
                                  <button
                                    key={sec.sectionId}
                                    type="button"
                                    onClick={() =>
                                      handleSelectSection(sec.sectionId, chap.chapter, major.id)
                                    }
                                    className={`group flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                                      isActive
                                        ? `${accent.activeItem} shadow-2xs`
                                        : 'border-transparent text-stone-600 hover:bg-stone-50 hover:text-stone-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                                    }`}
                                  >
                                    {isDone ? (
                                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                      <Circle
                                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                          isActive
                                            ? 'text-rose-500 dark:text-rose-400'
                                            : 'text-stone-300 dark:text-slate-600'
                                        }`}
                                      />
                                    )}

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] font-extrabold opacity-80">
                                          {sec.sectionId}
                                        </span>
                                        {sec.matchCount > 0 && normQuery && (
                                          <span className="rounded bg-amber-100 px-1 py-0.2 text-[10px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                                            {sec.matchCount} khớp
                                          </span>
                                        )}
                                        <span className="ml-auto shrink-0 rounded bg-stone-100/90 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                                          {qCount} câu
                                        </span>
                                      </div>
                                      <div className="mt-0.5 line-clamp-2 text-xs leading-snug font-semibold">
                                        {sec.sectionTitle}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header bar & Quick Review Mode Toggle */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-700 to-amber-700 text-amber-50 shadow-sm">
              <BookMarked className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-academic text-xl font-bold text-stone-900 dark:text-white sm:text-2xl">
                  Lý thuyết trọng tâm 4 tầng
                </h1>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {masteredCount}/{totalSections} mục đã thuộc
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-slate-400 sm:text-sm">
                Nắm chắc mạch lịch sử từ Chương → Mục lớn → Mục nhỏ → Mốc thời gian, văn kiện & bẫy
                đề thi trước khi bước vào luyện trắc nghiệm.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            {/* Nút mở mục lục trên mobile/tablet */}
            <button
              type="button"
              onClick={() => setMobileTocOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-bold text-stone-700 transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto lg:hidden"
            >
              <ListTree className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              Mở Mục lục ({activeSection.sectionId})
            </button>

            {/* Nút chuyển chế độ Ôn cấp tốc (Quick Review) */}
            <button
              type="button"
              onClick={() => setQuickReviewMode((prev) => !prev)}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:w-auto sm:text-sm ${
                quickReviewMode
                  ? 'border-amber-500 bg-amber-500 text-white shadow-sm shadow-amber-900/15 dark:border-amber-500 dark:bg-amber-600'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-amber-400 hover:bg-amber-50/70 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-amber-600 dark:hover:text-amber-300'
              }`}
            >
              <Zap className={`h-4 w-4 shrink-0 ${quickReviewMode ? 'fill-current' : 'text-amber-500'}`} />
              <span>
                {quickReviewMode
                  ? 'Đang bật: Ôn cấp tốc (Mốc & Từ khóa)'
                  : 'Ôn cấp tốc: Chỉ xem Mốc & Từ khóa'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Mobile Slide-Over TOC Drawer */}
      {mobileTocOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs"
            onClick={() => setMobileTocOpen(false)}
          />
          <aside className="relative z-10 flex h-dvh max-h-dvh w-[88%] max-w-sm flex-col overflow-hidden border-r border-stone-200 bg-[#faf8f5] shadow-2xl dark:border-slate-800 dark:bg-[#0f1420]">
            <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ListTree className="h-4 w-4 text-rose-700 dark:text-rose-400" />
                <span className="font-academic text-sm font-bold text-stone-900 dark:text-white">
                  Mục lục Lý thuyết (3 Chương)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileTocOpen(false)}
                aria-label="Đóng mục lục"
                className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-200 hover:text-stone-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{renderSidebarTree()}</div>
          </aside>
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Cột trái: Mục lục cây 3 cấp (Sticky + Fixed Viewport Height để cuộn độc lập trên Desktop) */}
        <aside className="hidden rounded-3xl border border-stone-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-20 lg:col-span-4 lg:flex lg:h-[calc(100vh-6rem)] lg:flex-col lg:overflow-hidden">
          {renderSidebarTree()}
        </aside>

        {/* Cột phải: Nội dung chi tiết */}
        <div className="min-w-0 space-y-5 lg:col-span-8">
          {/* Breadcrumb + Quick Hierarchy Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-stone-500 dark:text-slate-400"
            >
              <button
                type="button"
                onClick={() => setShowChapterOverview((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition hover:opacity-90 ${activeAccent.pill}`}
                title="Bấm để xem/ẩn Tổng quan Chương"
              >
                <span>Chương {activeChapter.chapter}</span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${showChapterOverview ? 'rotate-180' : ''}`}
                />
              </button>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
              <button
                type="button"
                onClick={() => setShowMajorSummary((v) => !v)}
                className="max-w-[200px] truncate rounded-lg px-1.5 py-1 text-stone-700 transition hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-slate-800 sm:max-w-[260px]"
                title={activeMajor.title}
              >
                Mục {activeMajor.id}: {activeMajor.title}
              </button>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
              <span className="font-bold text-rose-700 dark:text-rose-400">
                Mục {activeSection.sectionId}
              </span>
            </nav>

            <button
              type="button"
              onClick={() => setShowChapterOverview((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-600 transition hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Compass className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
              {showChapterOverview ? 'Ẩn tổng quan chương' : 'Xem tổng quan chương'}
            </button>
          </div>

          {/* Tầng 1: Thẻ Tổng quan toàn Chương (Mở rộng khi cần) */}
          {showChapterOverview && (
            <section
              className={`rounded-3xl border bg-gradient-to-br from-white to-stone-50/90 p-5 shadow-xs dark:from-slate-900 dark:to-slate-900/60 sm:p-6 ${activeAccent.border}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${activeAccent.pill}`}
                  >
                    Tầng 1 • Bức tranh toàn Chương {activeChapter.chapter} ({activeChapter.period})
                  </span>
                  <h2 className="font-academic mt-2 text-lg font-bold text-stone-900 dark:text-white">
                    {activeChapter.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handlePracticeCurrentChapter}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-800"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Luyện cả Chương {activeChapter.chapter} ({chapterQuizCount} câu)
                </button>
              </div>
              <ul className="mt-3.5 space-y-2">
                {activeChapter.overview.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-stone-700 dark:text-slate-300 sm:text-sm"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600 dark:bg-rose-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Tầng 2: Thẻ tóm tắt Mục lớn */}
          {showMajorSummary && (
            <section className="rounded-2xl border border-stone-200/90 bg-stone-50/90 p-4 dark:border-slate-800 dark:bg-slate-900/70 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-stone-500 uppercase dark:text-slate-400">
                    <Layers className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    <span>Mục lớn {activeMajor.id}</span>
                  </div>
                  <h3 className="mt-0.5 text-sm font-bold text-stone-900 dark:text-white sm:text-base">
                    {activeMajor.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                    {activeMajor.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePracticeCurrentMajor}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50 dark:border-rose-900/70 dark:bg-slate-800 dark:text-rose-300 dark:hover:bg-rose-950/50"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Luyện mục lớn {activeMajor.id} ({majorQuizCount} câu)
                </button>
              </div>
            </section>
          )}

          {/* Tầng 3: Thẻ tiêu đề & tóm tắt Mục nhỏ đang đọc */}
          <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs font-extrabold text-white dark:bg-rose-600">
                  Mục {activeSection.sectionId}
                </span>
                <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                  {activeSection.topics.length} đơn vị kiến thức
                </span>
                <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                  {sectionQuizCount} câu trắc nghiệm
                </span>
              </div>

              <button
                type="button"
                onClick={() => onToggleTheoryMastered(activeSection.sectionId)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isCurrentMastered
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:text-emerald-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isCurrentMastered ? 'Đã thuộc mục này' : 'Đánh dấu đã thuộc'}
              </button>
            </div>

            <h2 className="font-academic mt-3 break-words text-xl leading-snug font-bold text-stone-900 dark:text-white sm:text-2xl">
              {activeSection.sectionTitle}
            </h2>
            <p className="mt-2 break-words text-sm leading-relaxed text-stone-600 dark:text-slate-300">
              <RichText text={activeSection.summary} highlightQuery={searchQuery} />
            </p>

            {/* Quick jump pills tới từng đơn vị kiến thức trong mục */}
            {activeSection.topics.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-stone-100 pt-3.5 dark:border-slate-800">
                {activeSection.topics.map((topic, idx) => (
                  <a
                    key={topic.id}
                    href={`#${topic.id}`}
                    className="inline-flex max-w-full items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-700 dark:hover:text-rose-300"
                  >
                    <span className="shrink-0 font-extrabold text-rose-700 dark:text-rose-400">
                      {idx + 1}.
                    </span>
                    <span className="truncate sm:max-w-[240px]">{topic.heading}</span>
                  </a>
                ))}
              </div>
            )}
          </section>

          {/* Banner nhắc đang bật Quick Review */}
          {quickReviewMode && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-100">
              <div className="flex items-center gap-2.5 text-xs font-semibold sm:text-sm">
                <Zap className="h-4 w-4 shrink-0 fill-amber-500 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>Chế độ Ôn cấp tốc:</strong> Chỉ hiển thị Mốc thời gian, Từ khóa cốt lõi và
                  Bẫy đề thi giúp rà soát nhanh trước giờ vào phòng thi.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQuickReviewMode(false)}
                className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-amber-900 transition hover:bg-white dark:bg-amber-900/50 dark:text-amber-100 dark:hover:bg-amber-900"
              >
                Xem bản đầy đủ
              </button>
            </div>
          )}

          {/* Tầng 4: Các thẻ kiến thức chi tiết (Topics) */}
          <div className="space-y-4">
            {activeSection.topics.map((topic, idx) => {
              const isTopicMatched = normQuery && topicMatchesQuery(topic, normQuery);
              const coreKeywords = quickReviewMode ? extractCoreKeywords(topic.keyPoints) : [];

              if (quickReviewMode) {
                return (
                  <article
                    key={topic.id}
                    id={topic.id}
                    className={`scroll-mt-32 rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-slate-900 sm:p-5 md:scroll-mt-24 ${
                      isTopicMatched
                        ? 'border-amber-400 ring-2 ring-amber-400/20 dark:border-amber-500'
                        : 'border-stone-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="flex min-w-0 flex-1 items-start gap-2 text-base font-bold text-stone-900 dark:text-white">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-xs font-extrabold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                          {idx + 1}
                        </span>
                        <span className="min-w-0 break-words">
                          <RichText text={topic.heading} highlightQuery={searchQuery} />
                        </span>
                      </h3>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
                        <Calendar className="h-3.5 w-3.5" />
                        {topic.timeline}
                      </span>
                    </div>

                    {/* Từ khóa cốt lõi dạng chip dễ quét mắt */}
                    {coreKeywords.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {coreKeywords.map((kw, kwIdx) => (
                          <span
                            key={kwIdx}
                            className="inline-flex max-w-full items-center gap-1 break-words rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            <Sparkles className="h-3 w-3 shrink-0 text-amber-500" />
                            <span className="break-words">{highlightPlain(kw, searchQuery)}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Trích dẫn tóm gọn */}
                    {topic.quotes?.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-l-2 border-rose-500 pl-3 text-xs italic text-stone-800 dark:border-rose-400 dark:text-rose-100">
                        {topic.quotes.map((q, qIdx) => (
                          <p key={qIdx} className="break-words">
                            <RichText text={q} highlightQuery={searchQuery} />
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Bẫy đề thi ngắn gọn */}
                    {topic.examTips?.length > 0 && (
                      <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 dark:border-amber-700/70 dark:bg-amber-950/50">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-amber-950 uppercase dark:text-amber-200">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>Lưu ý dễ nhầm khi thi</span>
                        </div>
                        <ul className="mt-1 space-y-1 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                          {topic.examTips.map((tip, tIdx) => (
                            <li key={tIdx} className="break-words">
                              <RichText text={tip} highlightQuery={searchQuery} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              }

              // Chế độ Học chi tiết đầy đủ
              return (
                <article
                  key={topic.id}
                  id={topic.id}
                  className={`scroll-mt-32 rounded-3xl border bg-white p-5 shadow-xs transition dark:bg-slate-900 sm:p-6 md:scroll-mt-24 ${
                    isTopicMatched
                      ? 'border-amber-400 ring-2 ring-amber-400/20 dark:border-amber-500'
                      : 'border-stone-200 dark:border-slate-800'
                  }`}
                >
                  {/* Tiêu đề Topic + Badge Mốc thời gian */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3.5 dark:border-slate-800">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xs font-extrabold text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
                        {idx + 1}
                      </span>
                      <h3 className="font-academic break-words text-base leading-snug font-bold text-stone-900 dark:text-white sm:text-lg">
                        <RichText text={topic.heading} highlightQuery={searchQuery} />
                      </h3>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-200/90 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/70 dark:text-rose-200">
                      <Calendar className="h-3.5 w-3.5" />
                      {topic.timeline}
                    </span>
                  </div>

                  {/* Ý trọng tâm (keyPoints) */}
                  <ul className="mt-4 space-y-2.5">
                    {topic.keyPoints.map((kp, kpIdx) => (
                      <li
                        key={kpIdx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-stone-700 dark:text-slate-200"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600 dark:bg-rose-400" />
                        <span className="min-w-0 flex-1 break-words">
                          <RichText text={kp} highlightQuery={searchQuery} />
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Khung trích dẫn văn kiện / khẩu hiệu (quotes) */}
                  {topic.quotes?.length > 0 && (
                    <div className="mt-4 space-y-2 rounded-2xl border border-rose-200 border-l-4 border-l-rose-700 bg-rose-50/70 p-4 dark:border-rose-900/70 dark:border-l-rose-400 dark:bg-rose-950/35">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-rose-900 uppercase dark:text-rose-200">
                        <Quote className="h-3.5 w-3.5 shrink-0" />
                        <span>Trích dẫn văn kiện / Khẩu hiệu tiêu biểu</span>
                      </div>
                      {topic.quotes.map((quote, qIdx) => (
                        <blockquote
                          key={qIdx}
                          className="font-academic break-words text-sm leading-relaxed italic text-stone-900 dark:text-rose-50"
                        >
                          <RichText text={quote} highlightQuery={searchQuery} />
                        </blockquote>
                      ))}
                    </div>
                  )}

                  {/* Hộp cảnh báo "Lưu ý dễ nhầm khi thi" (examTips) */}
                  {topic.examTips?.length > 0 && (
                    <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700/70 dark:bg-amber-950/50">
                      <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-amber-950 uppercase dark:text-amber-200">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>Lưu ý dễ nhầm khi thi</span>
                      </div>
                      <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                        {topic.examTips.map((tip, tIdx) => (
                          <li key={tIdx} className="flex items-start gap-2">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
                            <span className="min-w-0 flex-1 break-words">
                              <RichText text={tip} highlightQuery={searchQuery} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Khối hành động cuối mục nhỏ: Đánh dấu đã thuộc + Luyện trắc nghiệm trực tiếp */}
          <section className="rounded-3xl border border-stone-200 bg-gradient-to-br from-white via-stone-50/70 to-rose-50/40 p-5 shadow-xs dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/20 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => onToggleTheoryMastered(activeSection.sectionId)}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center text-sm font-bold transition sm:w-auto ${
                  isCurrentMastered
                    ? 'border-emerald-400 bg-emerald-600 text-white shadow-sm shadow-emerald-900/15 hover:bg-emerald-700'
                    : 'border-stone-300 bg-white text-stone-800 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {isCurrentMastered
                    ? 'Đã nắm vững mục này (Bấm bỏ dấu)'
                    : 'Đánh dấu đã thuộc mục này'}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePracticeCurrentSection}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-center text-sm font-bold text-white shadow-sm shadow-rose-900/20 transition hover:bg-rose-800 sm:w-auto"
              >
                <Play className="h-4 w-4 shrink-0 fill-current" />
                <span>Luyện trắc nghiệm mục này ngay ({sectionQuizCount} câu)</span>
              </button>
            </div>

            {/* Phím tắt luyện nhanh theo cấp độ Mục lớn / Toàn Chương */}
            <div className="mt-4 flex flex-col gap-2 border-t border-stone-200/80 pt-3.5 dark:border-slate-800 sm:flex-row sm:flex-wrap sm:items-center">
              <span className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                Hoặc mở rộng phạm vi luyện:
              </span>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={handlePracticeCurrentMajor}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 transition hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-700 dark:hover:text-rose-300 sm:w-auto sm:py-1.5"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>Luyện cả mục lớn {activeMajor.id} ({majorQuizCount} câu)</span>
                </button>
                <button
                  type="button"
                  onClick={handlePracticeCurrentChapter}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 transition hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-700 dark:hover:text-rose-300 sm:w-auto sm:py-1.5"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>Luyện toàn bộ Chương {activeChapter.chapter} ({chapterQuizCount} câu)</span>
                </button>
              </div>
            </div>
          </section>

          {/* Điều hướng Mục trước / Mục tiếp theo */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {prevSection ? (
              <button
                type="button"
                onClick={() =>
                  handleSelectSection(
                    prevSection.sectionId,
                    prevSection.chapter,
                    prevSection.majorSectionId
                  )
                }
                className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-800"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-stone-400" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-stone-500 dark:text-slate-400">
                    Mục trước ({prevSection.sectionId})
                  </div>
                  <div className="truncate text-xs font-bold text-stone-800 dark:text-slate-100 sm:text-sm">
                    {prevSection.sectionTitle}
                  </div>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextSection && (
              <button
                type="button"
                onClick={() =>
                  handleSelectSection(
                    nextSection.sectionId,
                    nextSection.chapter,
                    nextSection.majorSectionId
                  )
                }
                className="flex items-center justify-end gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-right shadow-xs transition hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-800"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-stone-500 dark:text-slate-400">
                    Mục tiếp theo ({nextSection.sectionId})
                  </div>
                  <div className="truncate text-xs font-bold text-stone-800 dark:text-slate-100 sm:text-sm">
                    {nextSection.sectionTitle}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
