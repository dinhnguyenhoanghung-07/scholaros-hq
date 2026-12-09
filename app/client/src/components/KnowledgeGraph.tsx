import React, { useMemo, useState } from 'react';
import { DOMAIN_MAP, DOMAINS, DomainId, Note } from '../types';
import { extractWikiLinks } from '../utils/helpers';

interface KnowledgeGraphProps {
  notes: Note[];
  selectedNoteId: string | null;
  onSelectNote: (noteId: string) => void;
}

interface GraphNode {
  id: string;
  title: string;
  domain: DomainId;
  x: number;
  y: number;
  degree: number;
}

interface GraphEdge {
  from: string;
  to: string;
  kind: 'wiki' | 'tag';
}

export const KnowledgeGraph: React.FC<KnowledgeGraphProps> = ({
  notes,
  selectedNoteId,
  onSelectNote,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const width = 760;
    const height = 460;
    const titleMap = new Map<string, Note>();
    notes.forEach((n) => titleMap.set(n.title.trim().toLowerCase(), n));

    const edgeList: GraphEdge[] = [];
    const seenPairs = new Set<string>();
    const degreeMap = new Map<string, number>();

    // Explicit [[Wiki-Links]]
    notes.forEach((note) => {
      const targets = extractWikiLinks(note.content);
      targets.forEach((t) => {
        const matched = titleMap.get(t.trim().toLowerCase());
        if (matched && matched.id !== note.id) {
          const pairKey = [note.id, matched.id].sort().join('::');
          if (!seenPairs.has(`wiki:${pairKey}`)) {
            seenPairs.add(`wiki:${pairKey}`);
            edgeList.push({ from: note.id, to: matched.id, kind: 'wiki' });
            degreeMap.set(note.id, (degreeMap.get(note.id) || 0) + 1);
            degreeMap.set(matched.id, (degreeMap.get(matched.id) || 0) + 1);
          }
        }
      });
    });

    // Shared tags (subtle secondary connections)
    for (let i = 0; i < notes.length; i++) {
      for (let j = i + 1; j < notes.length; j++) {
        const a = notes[i];
        const b = notes[j];
        const pairKey = [a.id, b.id].sort().join('::');
        if (seenPairs.has(`wiki:${pairKey}`)) continue;
        const hasSharedTag = a.tags.some((t) => b.tags.includes(t));
        if (hasSharedTag) {
          seenPairs.add(`tag:${pairKey}`);
          edgeList.push({ from: a.id, to: b.id, kind: 'tag' });
          degreeMap.set(a.id, (degreeMap.get(a.id) || 0) + 1);
          degreeMap.set(b.id, (degreeMap.get(b.id) || 0) + 1);
        }
      }
    }

    // Domain quadrant centers
    const centers: Record<DomainId, { cx: number; cy: number }> = {
      it: { cx: width * 0.3, cy: height * 0.36 },
      language: { cx: width * 0.72, cy: height * 0.32 },
      exam: { cx: width * 0.32, cy: height * 0.72 },
      reading: { cx: width * 0.72, cy: height * 0.72 },
    };

    const grouped: Record<DomainId, Note[]> = { it: [], language: [], exam: [], reading: [] };
    notes.forEach((n) => grouped[n.domain].push(n));

    const nodeList: GraphNode[] = [];
    (Object.keys(grouped) as DomainId[]).forEach((domain) => {
      const list = grouped[domain];
      const { cx, cy } = centers[domain];
      const radius = list.length <= 1 ? 0 : Math.min(95, 42 + list.length * 14);
      list.forEach((n, idx) => {
        const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 4;
        nodeList.push({
          id: n.id,
          title: n.title,
          domain: n.domain,
          x: Math.round(cx + Math.cos(angle) * radius),
          y: Math.round(cy + Math.sin(angle) * radius),
          degree: degreeMap.get(n.id) || 0,
        });
      });
    });

    return { nodes: nodeList, edges: edgeList };
  }, [notes]);

  const nodeById = useMemo(() => {
    const m = new Map<string, GraphNode>();
    nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [nodes]);

  const domainAnchors: Record<DomainId, { x: number; y: number }> = {
    it: { x: 90, y: 34 },
    language: { x: 540, y: 34 },
    exam: { x: 90, y: 440 },
    reading: { x: 540, y: 440 },
  };

  return (
    <div className="h-full flex flex-col p-6 space-y-4 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Sơ đồ tri thức (Knowledge Graph)
          </h2>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            Nét liền: liên kết trực tiếp [[Tên ghi chú]] · Nét đứt: chung thẻ từ khóa · Nhấp nút để mở ghi chú.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
          {nodes.length} ghi chú · {edges.length} kết nối
        </span>
      </div>

      <div className="flex-1 min-h-[380px] rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#181715] flex items-center justify-center p-2 overflow-hidden">
        <svg viewBox="0 0 760 460" className="w-full h-full max-h-[520px]">
          {/* Subtle domain zone labels */}
          {DOMAINS.map((d) => (
            <text
              key={d.id}
              x={domainAnchors[d.id].x}
              y={domainAnchors[d.id].y}
              className="fill-[#8A837A] dark:fill-[#78716C] text-[11px] font-medium"
            >
              {d.icon} {d.label}
            </text>
          ))}

          {/* Edges */}
          {edges.map((edge, idx) => {
            const a = nodeById.get(edge.from);
            const b = nodeById.get(edge.to);
            if (!a || !b) return null;
            const highlighted =
              hoveredId === edge.from ||
              hoveredId === edge.to ||
              selectedNoteId === edge.from ||
              selectedNoteId === edge.to;

            return (
              <line
                key={idx}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="currentColor"
                strokeWidth={edge.kind === 'wiki' ? (highlighted ? 1.8 : 1.2) : 1}
                strokeDasharray={edge.kind === 'tag' ? '4 4' : undefined}
                className={
                  highlighted
                    ? 'text-[#1C1917] dark:text-[#F2EFE9] opacity-85'
                    : 'text-[#A8A29E] dark:text-[#57534E] opacity-55'
                }
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isSelected = node.id === selectedNoteId;
            const isHovered = node.id === hoveredId;
            const r = Math.min(14, 7 + node.degree * 1.5);
            const shortTitle =
              node.title.length > 26 ? `${node.title.slice(0, 25)}…` : node.title;

            return (
              <g
                key={node.id}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectNote(node.id)}
                className="cursor-pointer"
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected || isHovered ? r + 2.5 : r}
                  className={
                    isSelected
                      ? 'fill-[#1C1917] dark:fill-[#F2EFE9]'
                      : 'fill-[#FFFFFF] dark:fill-[#1C1B19] stroke-[#1C1917] dark:stroke-[#F2EFE9]'
                  }
                  strokeWidth={isSelected ? 0 : 1.5}
                />
                <text
                  x={node.x}
                  y={node.y + r + 15}
                  textAnchor="middle"
                  className={`text-[11px] select-none ${
                    isSelected || isHovered
                      ? 'fill-[#1C1917] dark:fill-[#F2EFE9] font-semibold'
                      : 'fill-[#57534E] dark:fill-[#A8A29E]'
                  }`}
                >
                  {shortTitle}
                </text>
                <title>
                  {node.title} ({DOMAIN_MAP[node.domain].label})
                </title>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
