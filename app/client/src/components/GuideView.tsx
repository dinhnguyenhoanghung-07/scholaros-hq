import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Compass,
  GraduationCap,
  HelpCircle,
  History,
  Keyboard,
  Lightbulb,
  Search,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trees,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../types';
import {
  GUIDE_AI_MATRIX,
  GUIDE_CATEGORIES,
  GUIDE_CHANGELOG,
  GUIDE_FAQ,
  GUIDE_META,
  GUIDE_QUICK_START,
  GUIDE_SHORTCUTS,
  type GuideBadge,
  type GuideCategory,
  type GuideCategoryId,
  type GuideIconName,
  type GuideItem,
} from '../data/userGuideData';
import { playSoftTap } from '../utils/audio';

export interface GuideViewProps {
  onNavigateTab: (tab: ActiveTab) => void;
  initialCategory?: GuideCategoryId | 'all' | null;
  initialQuery?: string | null;
  requestKey?: number;
  onClearInitialTarget?: () => void;
}

const CATEGORY_ICON_MAP: Record<GuideIconName, React.FC<{ className?: string }>> = {
  compass: Compass,
  trees: Trees,
  graduation: GraduationCap,
  sparkles: Sparkles,
  book: BookOpen,
  timer: Timer,
  sliders: SlidersHorizontal,
};

const BADGE_STYLE_MAP: Record<GuideBadge, string> = {
  Mới: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
  'Khuyên dùng': 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/25',
  AI: 'bg-violet-500/12 text-violet-800 dark:text-violet-300 border-violet-500/25',
  Offline: 'bg-stone-500/12 text-stone-700 dark:text-stone-300 border-stone-500/25',
};

function normalizeViSearch(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesTokens(haystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const normalized = normalizeViSearch(haystack);
  return tokens.every((tok) => normalized.includes(tok));
}

export const GuideView: React.FC<GuideViewProps> = ({
  onNavigateTab,
  initialCategory,
  initialQuery,
  requestKey,
  onClearInitialTarget,
}) => {
  const [activeCategory, setActiveCategory] = useState<GuideCategoryId | 'all'>('start');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqIds, setOpenFaqIds] = useState<string[]>([GUIDE_FAQ[0]?.id || '']);
  const [openChangelogIds, setOpenChangelogIds] = useState<string[]>([
    GUIDE_CHANGELOG[0]?.id || '',
  ]);
  const categoriesAnchorRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialCategory && !initialQuery) return;
    if (initialQuery) {
      setSearchQuery(initialQuery);
    } else {
      setSearchQuery('');
    }
    if (initialCategory) {
      setActiveCategory(initialCategory);
      requestAnimationFrame(() => {
        categoriesAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    onClearInitialTarget?.();
  }, [initialCategory, initialQuery, requestKey, onClearInitialTarget]);

  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;
  const searchTokens = useMemo(
    () => (trimmedQuery ? normalizeViSearch(trimmedQuery).split(' ').filter(Boolean) : []),
    [trimmedQuery]
  );

  // Filtered guide categories when searching vs selected category
  const filteredCategoryGroups = useMemo<
    Array<{ category: GuideCategory; items: GuideItem[] }>
  >(() => {
    if (!isSearching) {
      if (activeCategory === 'all') {
        return GUIDE_CATEGORIES.map((category) => ({ category, items: category.items }));
      }
      const selected = GUIDE_CATEGORIES.find((c) => c.id === activeCategory) || GUIDE_CATEGORIES[0];
      return selected ? [{ category: selected, items: selected.items }] : [];
    }

    const matched: Array<{ category: GuideCategory; items: GuideItem[] }> = [];
    for (const category of GUIDE_CATEGORIES) {
      const catHaystack = `${category.title} ${category.shortTitle} ${category.description}`;
      const matchedItems = category.items.filter((item) => {
        const itemHaystack = `${catHaystack} ${item.title} ${item.badge || ''} ${item.summary} ${item.steps.join(' ')} ${item.tip || ''} ${item.keywords.join(' ')}`;
        return matchesTokens(itemHaystack, searchTokens);
      });
      if (matchedItems.length > 0) {
        matched.push({ category, items: matchedItems });
      }
    }
    return matched;
  }, [isSearching, activeCategory, searchTokens]);

  const filteredAiEntries = useMemo(() => {
    if (!isSearching) return GUIDE_AI_MATRIX;
    return GUIDE_AI_MATRIX.filter((entry) =>
      matchesTokens(
        `${entry.name} ${entry.tag} ${entry.role} ${entry.whenToUse} ${entry.strength} ${entry.keywords.join(' ')}`,
        searchTokens
      )
    );
  }, [isSearching, searchTokens]);

  const filteredShortcuts = useMemo(() => {
    if (!isSearching) return GUIDE_SHORTCUTS;
    return GUIDE_SHORTCUTS.filter((sc) =>
      matchesTokens(
        `${sc.keys.join(' ')} ${sc.title} ${sc.description} ${sc.where} ${sc.keywords.join(' ')}`,
        searchTokens
      )
    );
  }, [isSearching, searchTokens]);

  const filteredFaqs = useMemo(() => {
    if (!isSearching) return GUIDE_FAQ;
    return GUIDE_FAQ.filter((faq) =>
      matchesTokens(`${faq.question} ${faq.answer} ${faq.keywords.join(' ')}`, searchTokens)
    );
  }, [isSearching, searchTokens]);

  const totalSearchMatches = useMemo(() => {
    if (!isSearching) return 0;
    const guideCount = filteredCategoryGroups.reduce((sum, g) => sum + g.items.length, 0);
    return guideCount + filteredAiEntries.length + filteredShortcuts.length + filteredFaqs.length;
  }, [
    isSearching,
    filteredCategoryGroups,
    filteredAiEntries.length,
    filteredShortcuts.length,
    filteredFaqs.length,
  ]);

  const gemini4Entries = useMemo(
    () => filteredAiEntries.filter((e) => e.group === 'gemini4'),
    [filteredAiEntries]
  );
  const studioAiEntries = useMemo(
    () => filteredAiEntries.filter((e) => e.group === 'studio'),
    [filteredAiEntries]
  );

  const toggleFaq = (id: string) => {
    playSoftTap();
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleChangelog = (id: string) => {
    playSoftTap();
    setOpenChangelogIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleJump = (tab: ActiveTab) => {
    playSoftTap();
    onNavigateTab(tab);
  };

  const totalGuideCards = useMemo(
    () => GUIDE_CATEGORIES.reduce((sum, cat) => sum + cat.items.length, 0),
    []
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 sm:pb-24 space-y-8 overflow-x-hidden">
      {/* =====================================================================
          HEADER & INSTANT SEARCH
         ===================================================================== */}
      <header className="pb-6 border-b border-[#E5E2D9] dark:border-[#262623] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-sans text-[#6B655E] dark:text-[#A6A096]">
              <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                {GUIDE_META.version}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Cập nhật {GUIDE_META.lastUpdated}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalGuideCards} mục hướng dẫn thực chiến</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] tracking-tight">
              Cẩm nang sử dụng ScholarOS
            </h1>

            <p className="text-sm text-[#57534E] dark:text-[#B5AFA5] max-w-2xl leading-relaxed font-sans">
              {GUIDE_META.tagline}
            </p>
          </div>

          {/* Realtime Search Input */}
          <div className="w-full lg:w-[380px] shrink-0">
            <label htmlFor="guide-instant-search" className="sr-only">
              Tìm tính năng, cách dùng, phím tắt
            </label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#78716C] dark:text-[#9B958C] absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                id="guide-instant-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tính năng, cách dùng, phím tắt..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#2F2E2A] bg-[#FFFFFF] dark:bg-[#161614] text-sm font-sans text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] dark:placeholder:text-[#7E7870] focus:outline-none focus:ring-2 focus:ring-[#1C1917]/20 dark:focus:ring-[#E5C07B]/35 transition-shadow"
              />
              {isSearching && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 p-1 rounded-lg text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#242320] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {isSearching && (
              <p className="mt-2 text-xs font-sans text-[#57534E] dark:text-[#A6A096] tabular-nums">
                Tìm thấy{' '}
                <strong className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {totalSearchMatches}
                </strong>{' '}
                kết quả khớp trên toàn bộ 7 nhóm, bảng AI, phím tắt và hỏi đáp cho “{trimmedQuery}”.
              </p>
            )}
          </div>
        </div>
      </header>

      {/* =====================================================================
          EMPTY SEARCH STATE
         ===================================================================== */}
      {isSearching && totalSearchMatches === 0 && (
        <section className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] p-8 text-center space-y-3">
          <p className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Chưa thấy mục nào khớp với “{trimmedQuery}”
          </p>
          <p className="text-sm font-sans text-[#57534E] dark:text-[#A6A096] max-w-md mx-auto">
            Thử từ khóa ngắn hơn như <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">Cây Sồi</span>,{' '}
            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">PDF</span>,{' '}
            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">C++</span>,{' '}
            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">Nano Banana</span>,{' '}
            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">SM-2</span> hoặc{' '}
            <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">Focus</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setSearchQuery('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-sans font-medium cursor-pointer"
          >
            Xem lại toàn bộ cẩm nang
          </button>
        </section>
      )}

      {/* =====================================================================
          QUICK START IN 60 SECONDS (Hidden while searching so results lead)
         ===================================================================== */}
      {!isSearching && (
        <section aria-labelledby="guide-quickstart-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="guide-quickstart-heading"
                className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
              >
                Bắt đầu nhanh trong 60 giây
              </h2>
              <p className="text-xs sm:text-sm font-sans text-[#57534E] dark:text-[#A6A096] mt-0.5">
                3 bước thực chiến để vào guồng học ngay — bấm trực tiếp từng bước để nhảy sang trang tương ứng.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {GUIDE_QUICK_START.map((step) => (
              <div
                key={step.stepNumber}
                className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-sans text-[#6B655E] dark:text-[#A6A096]">
                    <span className="font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                      Bước {step.stepNumber}
                    </span>
                    <span>{step.durationLabel}</span>
                  </div>
                  <h3 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] font-sans text-[#57534E] dark:text-[#B5AFA5] leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#EFECE6] dark:border-[#22221F]">
                  <button
                    type="button"
                    onClick={() => handleJump(step.targetTab)}
                    className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:opacity-75 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    <span>{step.targetLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          7 CATEGORIES FILTER BAR & FEATURE GUIDE CARDS
         ===================================================================== */}
      {(!isSearching || filteredCategoryGroups.length > 0) && (
        <section
          ref={categoriesAnchorRef}
          aria-labelledby="guide-categories-heading"
          className="space-y-5 scroll-mt-6"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="guide-categories-heading"
                className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
              >
                {isSearching ? 'Kết quả theo nhóm tính năng' : 'Hướng dẫn chi tiết theo 7 nhóm'}
              </h2>
              {!isSearching && (
                <span className="text-xs font-sans text-[#6B655E] dark:text-[#A6A096]">
                  Chọn từng nhóm để đọc gọn hoặc bấm “Tất cả” để xem trọn bộ
                </span>
              )}
            </div>

            {/* Interactive Category Pills Bar — horizontal smooth scroll on Mobile */}
            {!isSearching && (
              <div
                className="flex items-center md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar pb-1 -mx-1 px-1"
                role="tablist"
                aria-label="Chọn nhóm hướng dẫn"
              >
                {GUIDE_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICON_MAP[cat.iconName];
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        playSoftTap();
                        setActiveCategory(cat.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-sans font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1C1917] text-[#FAF9F6] border-[#1C1917] dark:bg-[#F2EFE9] dark:text-[#141312] dark:border-[#F2EFE9]'
                          : 'bg-[#FFFFFF] dark:bg-[#161614] text-[#57534E] dark:text-[#B5AFA5] border-[#E5E2D9] dark:border-[#262623] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:border-[#CFC9BE] dark:hover:border-[#3A3834]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="tabular-nums">{cat.order}.</span>
                      <span>{cat.shortTitle}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'all'}
                  onClick={() => {
                    playSoftTap();
                    setActiveCategory('all');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-sans font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-[#1C1917] text-[#FAF9F6] border-[#1C1917] dark:bg-[#F2EFE9] dark:text-[#141312] dark:border-[#F2EFE9]'
                      : 'bg-[#FAF9F6] dark:bg-[#1A1A18] text-[#57534E] dark:text-[#B5AFA5] border-[#E5E2D9] dark:border-[#262623] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  <span>Tất cả ({GUIDE_CATEGORIES.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Category Sections & Open Cards Grid */}
          <div className="space-y-8">
            {filteredCategoryGroups.map(({ category, items }) => {
              const CatIcon = CATEGORY_ICON_MAP[category.iconName];
              return (
                <div key={category.id} className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FAF9F6] dark:bg-[#1A1A18] flex items-center justify-center shrink-0 mt-0.5">
                      <CatIcon className="w-4 h-4 text-[#1C1917] dark:text-[#F2EFE9]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                        <span className="tabular-nums mr-1.5">{category.order}.</span>
                        {category.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-sans text-[#57534E] dark:text-[#A6A096] mt-0.5">
                        {category.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                    {items.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3.5">
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug min-w-0">
                              {item.title}
                            </h4>
                            {item.badge && (
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[11px] font-sans font-medium whitespace-nowrap shrink-0 ${BADGE_STYLE_MAP[item.badge]}`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>

                          {/* Summary ("Dùng để làm gì?") */}
                          <div className="space-y-1">
                            <p className="text-[11px] font-sans font-semibold text-[#6B655E] dark:text-[#A6A096]">
                              Dùng để làm gì?
                            </p>
                            <p className="text-xs sm:text-[13.5px] font-sans text-[#3F3B37] dark:text-[#D6D1C7] leading-relaxed">
                              {item.summary}
                            </p>
                          </div>

                          {/* Steps ("Cách dùng nhanh") */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-sans font-semibold text-[#6B655E] dark:text-[#A6A096]">
                              Cách dùng nhanh
                            </p>
                            <ol className="space-y-1.5">
                              {item.steps.map((stepText, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2.5 text-xs sm:text-[13px] font-sans text-[#44403C] dark:text-[#CFCAC0] leading-relaxed"
                                >
                                  <span className="w-5 h-5 rounded-md bg-[#F3F1EC] dark:bg-[#22211E] text-[#1C1917] dark:text-[#F2EFE9] text-[11px] font-semibold tabular-nums inline-flex items-center justify-center shrink-0 mt-0.5">
                                    {idx + 1}
                                  </span>
                                  <span className="min-w-0">{stepText}</span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Calm Tip Box */}
                          {item.tip && (
                            <div className="rounded-xl border border-[#E6DFD1] dark:border-[#2C2A25] bg-[#FAF7F0] dark:bg-[#1B1A17] px-3.5 py-2.5 flex items-start gap-2.5">
                              <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                              <p className="text-xs font-sans text-[#4B443C] dark:text-[#CBC5B9] leading-relaxed min-w-0">
                                <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                  Mẹo hay:{' '}
                                </span>
                                {item.tip}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Action Footer */}
                        {item.targetTab && (
                          <div className="pt-3 border-t border-[#EFECE6] dark:border-[#22221F] flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => handleJump(item.targetTab!)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#2F2E2A] bg-[#FAF9F6] dark:bg-[#1B1A18] hover:bg-[#1C1917] hover:text-[#FAF9F6] hover:border-[#1C1917] dark:hover:bg-[#F2EFE9] dark:hover:text-[#141312] dark:hover:border-[#F2EFE9] text-xs font-sans font-medium text-[#1C1917] dark:text-[#F2EFE9] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <span>{item.targetLabel || 'Mở ngay'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          GOOGLE AI QUICK MATRIX (Gemini 4 + Studio AI)
         ===================================================================== */}
      {filteredAiEntries.length > 0 && (
        <section
          aria-labelledby="guide-ai-matrix-heading"
          className="pt-6 border-t border-[#E5E2D9] dark:border-[#262623] space-y-5"
        >
          <div className="space-y-1">
            <h2
              id="guide-ai-matrix-heading"
              className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
            >
              Bảng chọn nhanh AI Google (Gemini 4 & Studio Đa phương tiện)
            </h2>
            <p className="text-xs sm:text-sm font-sans text-[#57534E] dark:text-[#A6A096]">
              Tra nhanh nên dùng model nào cho từng việc để vừa nhanh vừa đạt độ chính xác cao nhất.
            </p>
          </div>

          {gemini4Entries.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-sans font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                1. Bảng chọn 4 tùy chọn Google Gemini 4
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
                {gemini4Entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-sans font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {entry.name}
                        </p>
                      </div>
                      <p className="text-[11px] font-sans font-medium text-[#6B655E] dark:text-[#A6A096]">
                        {entry.tag} · {entry.role}
                      </p>
                      <p className="text-xs font-sans text-[#44403C] dark:text-[#D1CCC2] leading-relaxed">
                        <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          Dùng khi:{' '}
                        </span>
                        {entry.whenToUse}
                      </p>
                      <p className="text-xs font-sans text-[#57534E] dark:text-[#A6A096] leading-relaxed">
                        <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          Điểm mạnh:{' '}
                        </span>
                        {entry.strength}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJump(entry.targetTab)}
                      className="inline-flex items-center gap-1 text-xs font-sans font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:opacity-75 pt-2 border-t border-[#EFECE6] dark:border-[#22221F] whitespace-nowrap cursor-pointer"
                    >
                      <span>{entry.targetLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {studioAiEntries.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-sans font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                2. 4 công cụ AI chuyên biệt (Ảnh · Video · Nhạc · Nghiên cứu sâu)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
                {studioAiEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FAF9F6] dark:bg-[#191917] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <p className="text-sm font-sans font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {entry.name}
                      </p>
                      <p className="text-[11px] font-sans font-medium text-[#6B655E] dark:text-[#A6A096]">
                        {entry.tag} · {entry.role}
                      </p>
                      <p className="text-xs font-sans text-[#44403C] dark:text-[#D1CCC2] leading-relaxed">
                        <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          Dùng khi:{' '}
                        </span>
                        {entry.whenToUse}
                      </p>
                      <p className="text-xs font-sans text-[#57534E] dark:text-[#A6A096] leading-relaxed">
                        <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          Điểm mạnh:{' '}
                        </span>
                        {entry.strength}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJump(entry.targetTab)}
                      className="inline-flex items-center gap-1 text-xs font-sans font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:opacity-75 pt-2 border-t border-[#E5E2D9] dark:border-[#262623] whitespace-nowrap cursor-pointer"
                    >
                      <span>{entry.targetLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          KEYBOARD SHORTCUTS GRID
         ===================================================================== */}
      {filteredShortcuts.length > 0 && (
        <section
          aria-labelledby="guide-shortcuts-heading"
          className="pt-6 border-t border-[#E5E2D9] dark:border-[#262623] space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-[#1C1917] dark:text-[#F2EFE9] shrink-0" />
            <div>
              <h2
                id="guide-shortcuts-heading"
                className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
              >
                Phím tắt tăng tốc thao tác
              </h2>
              <p className="text-xs sm:text-sm font-sans text-[#57534E] dark:text-[#A6A096]">
                5 tổ hợp phím hay dùng nhất giúp bạn chuyển trang, dán ảnh đề bài và chạy code C++ liền tay.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredShortcuts.map((sc) => (
              <div
                key={sc.id}
                className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1">
                    {sc.keys.map((keyLabel, idx) => (
                      <React.Fragment key={keyLabel}>
                        {idx > 0 && (
                          <span className="text-[11px] font-sans text-[#8A837A]">+</span>
                        )}
                        <kbd className="px-2 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#1F1E1B] text-xs font-mono font-medium text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_0_rgba(0,0,0,0.06)]">
                          {keyLabel}
                        </kbd>
                      </React.Fragment>
                    ))}
                  </div>
                  <span className="text-[11px] font-sans text-[#6B655E] dark:text-[#A6A096] text-right">
                    {sc.where}
                  </span>
                </div>
                <p className="text-sm font-sans font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  {sc.title}
                </p>
                <p className="text-xs font-sans text-[#57534E] dark:text-[#A6A096] leading-relaxed">
                  {sc.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          FAQ ACCORDION
         ===================================================================== */}
      {filteredFaqs.length > 0 && (
        <section
          aria-labelledby="guide-faq-heading"
          className="pt-6 border-t border-[#E5E2D9] dark:border-[#262623] space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#1C1917] dark:text-[#F2EFE9] shrink-0" />
            <div>
              <h2
                id="guide-faq-heading"
                className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
              >
                Hỏi đáp nhanh (FAQ)
              </h2>
              <p className="text-xs sm:text-sm font-sans text-[#57534E] dark:text-[#A6A096]">
                Giải đáp những thắc mắc phổ biến nhất về lưu trữ dữ liệu, môn Toán và sử dụng đa thiết bị.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => {
              const isOpen = isSearching || openFaqIds.includes(faq.id);
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(faq.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] dark:hover:bg-[#1B1A18] transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-sans font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6B655E] dark:text-[#9B958C] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 border-t border-[#EFECE6] dark:border-[#22221F]">
                      <p className="text-xs sm:text-[13.5px] font-sans text-[#44403C] dark:text-[#CFCAC0] leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          CHANGELOG (Latest open by default, older entries collapsible)
         ===================================================================== */}
      {!isSearching && (
        <section
          aria-labelledby="guide-changelog-heading"
          className="pt-6 border-t border-[#E5E2D9] dark:border-[#262623] space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[#1C1917] dark:text-[#F2EFE9] shrink-0" />
            <div>
              <h2
                id="guide-changelog-heading"
                className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]"
              >
                Nhật ký cập nhật mới nhất
              </h2>
              <p className="text-xs sm:text-sm font-sans text-[#57534E] dark:text-[#A6A096]">
                Theo dõi các tính năng và cải tiến vừa được bổ sung vào ScholarOS Ultra.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {GUIDE_CHANGELOG.map((entry, idx) => {
              const isLatest = idx === 0;
              const isOpen = openChangelogIds.includes(entry.id);
              return (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#161614] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleChangelog(entry.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-[#FAF9F6] dark:hover:bg-[#1B1A18] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-sans text-[#6B655E] dark:text-[#A6A096]">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {entry.version}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{entry.date}</span>
                        {isLatest && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              Mới nhất
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-sm sm:text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                        {entry.title}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6B655E] dark:text-[#9B958C] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 pt-2 border-t border-[#EFECE6] dark:border-[#22221F]">
                      <ul className="space-y-2">
                        {entry.highlights.map((line, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-xs sm:text-[13.5px] font-sans text-[#44403C] dark:text-[#CFCAC0] leading-relaxed"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#78716C] dark:bg-[#A6A096] shrink-0 mt-2"
                              aria-hidden="true"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
