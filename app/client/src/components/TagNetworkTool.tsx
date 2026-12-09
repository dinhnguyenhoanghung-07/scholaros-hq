import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Hash,
  HelpCircle,
  Layers,
  Search,
} from 'lucide-react';
import {
  ActiveTab,
  DOMAIN_MAP,
  FlashcardDeck,
  LibraryResource,
  Note,
  Quiz,
} from '../types';

interface TagNetworkToolProps {
  notes: Note[];
  decks: FlashcardDeck[];
  library: LibraryResource[];
  quizzes: Quiz[];
  onSelectNote: (noteId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
}

interface TaggedResourceItem {
  id: string;
  kind: 'note' | 'deck' | 'library' | 'quiz';
  title: string;
  subtitle: string;
  tags: string[];
}

export const TagNetworkTool: React.FC<TagNetworkToolProps> = ({
  notes,
  decks,
  library,
  quizzes,
  onSelectNote,
  onNavigate,
}) => {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const { items, tagCounts, edges } = useMemo(() => {
    const allItems: TaggedResourceItem[] = [];
    const counts = new Map<string, number>();
    const edgeMap = new Map<string, number>();

    const registerTags = (tags: string[]) => {
      const unique = Array.from(new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean)));
      unique.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
      for (let i = 0; i < unique.length; i++) {
        for (let j = i + 1; j < unique.length; j++) {
          const [a, b] = [unique[i], unique[j]].sort();
          const key = `${a}::${b}`;
          edgeMap.set(key, (edgeMap.get(key) || 0) + 1);
        }
      }
      return unique;
    };

    notes.forEach((n) => {
      const tags = registerTags([...n.tags, DOMAIN_MAP[n.domain].shortLabel.toLowerCase()]);
      allItems.push({
        id: n.id,
        kind: 'note',
        title: n.title,
        subtitle: `Sổ tay · ${DOMAIN_MAP[n.domain].label}`,
        tags,
      });
    });

    decks.forEach((d) => {
      const domainTag = DOMAIN_MAP[d.domain].shortLabel.toLowerCase();
      const extra = d.isLanguageDeck ? ['ielts', 'từ-vựng'] : [d.domain];
      const tags = registerTags([domainTag, ...extra]);
      allItems.push({
        id: d.id,
        kind: 'deck',
        title: d.title,
        subtitle: `Bộ thẻ SM-2 · ${DOMAIN_MAP[d.domain].label}`,
        tags,
      });
    });

    library.forEach((r) => {
      const tags = registerTags([
        DOMAIN_MAP[r.domain].shortLabel.toLowerCase(),
        r.type === 'book' ? 'sách' : r.type === 'video' ? 'video' : r.type,
      ]);
      allItems.push({
        id: r.id,
        kind: 'library',
        title: r.title,
        subtitle: `Thư viện · ${r.authorOrSource}`,
        tags,
      });
    });

    quizzes.forEach((q) => {
      const tags = registerTags([DOMAIN_MAP[q.domain].shortLabel.toLowerCase(), 'quiz']);
      allItems.push({
        id: q.id,
        kind: 'quiz',
        title: q.title,
        subtitle: `Bài kiểm tra · ${q.questions.length} câu`,
        tags,
      });
    });

    const sortedTags = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const edgeList = Array.from(edgeMap.entries()).map(([key, weight]) => {
      const [source, target] = key.split('::');
      return { source, target, weight };
    });

    return { items: allItems, tagCounts: sortedTags, edges: edgeList };
  }, [notes, decks, library, quizzes]);

  const activeTag = selectedTag || tagCounts[0]?.[0] || null;

  const filteredTags = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    if (!q) return tagCounts;
    return tagCounts.filter(([tag]) => tag.includes(q));
  }, [tagCounts, query]);

  // Top 14 tags for SVG graph clarity
  const graphNodes = useMemo(() => {
    const top = tagCounts.slice(0, 14);
    const cx = 250;
    const cy = 165;
    const r = 115;
    return top.map(([tag, count], idx) => {
      const angle = (idx / Math.max(1, top.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        tag,
        count,
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
      };
    });
  }, [tagCounts]);

  const graphEdges = useMemo(() => {
    const nodeMap = new Map(graphNodes.map((n) => [n.tag, n]));
    return edges
      .map((e) => {
        const s = nodeMap.get(e.source);
        const t = nodeMap.get(e.target);
        if (!s || !t) return null;
        return { ...e, s, t };
      })
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
  }, [edges, graphNodes]);

  const matchingItems = useMemo(() => {
    if (!activeTag) return items;
    return items.filter((item) => item.tags.includes(activeTag));
  }, [items, activeTag]);

  const handleOpenItem = (item: TaggedResourceItem) => {
    if (item.kind === 'note') {
      onSelectNote(item.id);
    } else if (item.kind === 'deck') {
      onNavigate('flashcards');
    } else if (item.kind === 'library') {
      onNavigate('library');
    } else {
      onNavigate('quiz');
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#FAF9F6] dark:bg-[#141312]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div>
            <h2 className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              Mạng lưới #Tag liên kết chéo tri thức
            </h2>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5 tabular-nums">
              {tagCounts.length} chủ đề đang kết nối qua {notes.length} ghi chú, {decks.length} bộ thẻ, {library.length} tài liệu và {quizzes.length} bài Quiz
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B655E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Lọc #tag..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
            />
          </div>
        </div>

        {/* Tag Cloud */}
        <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap gap-2">
          {filteredTags.map(([tag, count]) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                }`}
              >
                <Hash className="w-3 h-3 opacity-70" />
                <span>{tag}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Co-occurrence Network SVG */}
          <div className="lg:col-span-6 p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2">
            <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
              Bản đồ đồng xuất hiện giữa các #Tag (nhấn vào nút để lọc)
            </p>
            <svg viewBox="0 0 500 330" className="w-full h-[300px]">
              {graphEdges.map((edge, idx) => {
                const isConnected = activeTag && (edge.source === activeTag || edge.target === activeTag);
                return (
                  <line
                    key={idx}
                    x1={edge.s.x}
                    y1={edge.s.y}
                    x2={edge.t.x}
                    y2={edge.t.y}
                    stroke="currentColor"
                    className={
                      isConnected
                        ? 'text-[#D97706] dark:text-[#FBBF24]'
                        : 'text-[#E6E2DA] dark:text-[#2D2B28]'
                    }
                    strokeWidth={isConnected ? 2 : 1}
                    opacity={activeTag && !isConnected ? 0.35 : 0.9}
                  />
                );
              })}
              {graphNodes.map((n) => {
                const isActive = n.tag === activeTag;
                const radius = Math.min(20, 10 + n.count * 2);
                return (
                  <g
                    key={n.tag}
                    onClick={() => setSelectedTag(n.tag)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={radius}
                      className={
                        isActive
                          ? 'fill-[#1C1917] dark:fill-[#F2EFE9]'
                          : 'fill-[#F5F3EE] dark:fill-[#262422] stroke-[#A8A29E] dark:stroke-[#57534E]'
                      }
                      strokeWidth={1.2}
                    />
                    <text
                      x={n.x}
                      y={n.y + radius + 13}
                      textAnchor="middle"
                      className="text-[10px] fill-[#1C1917] dark:fill-[#F2EFE9] font-medium"
                    >
                      #{n.tag}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Matching Resources */}
          <div className="lg:col-span-6 p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#EFECE6] dark:border-[#262422]">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Tài nguyên gắn #{activeTag || 'tất-cả'}
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                {matchingItems.length} mục
              </span>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {matchingItems.map((item) => {
                const Icon =
                  item.kind === 'note'
                    ? BookOpen
                    : item.kind === 'deck'
                      ? Layers
                      : item.kind === 'library'
                        ? BookMarked
                        : HelpCircle;
                return (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="w-full text-left p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0 text-[#6B655E] dark:text-[#9B958C]" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] underline underline-offset-4 text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                      Mở
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
