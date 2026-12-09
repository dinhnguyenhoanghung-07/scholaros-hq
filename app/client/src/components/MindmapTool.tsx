import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  GitBranch,
  Maximize2,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DOMAINS, DOMAIN_MAP, DomainId, MindmapDocument, MindmapNode } from '../types';
import { createId } from '../utils/helpers';
import { getTodayDateStr } from '../utils/sm2';
import {
  addSiblingMindmapNode,
  deleteMindmapNode,
  loadMindmaps,
  saveMindmaps,
  updateMindmapNode,
} from '../utils/mindmapStorage';

interface PositionedNode {
  node: MindmapNode;
  x: number;
  y: number;
  depth: number;
  parentX?: number;
  parentY?: number;
  hasChildren: boolean;
}

const NODE_W = 196;
const NODE_H = 44;
const H_GAP = 72;
const V_GAP = 18;

function measureSubtreeHeight(node: MindmapNode): number {
  if (node.collapsed || node.children.length === 0) return NODE_H;
  const childrenSum = node.children.reduce((sum, c) => sum + measureSubtreeHeight(c), 0);
  const gaps = Math.max(0, node.children.length - 1) * V_GAP;
  return Math.max(NODE_H, childrenSum + gaps);
}

function layoutMindmapTree(
  node: MindmapNode,
  depth: number,
  topY: number,
  parentCenter?: { x: number; y: number },
  acc: PositionedNode[] = []
): { nodes: PositionedNode[]; totalHeight: number } {
  const subtreeH = measureSubtreeHeight(node);
  const x = 36 + depth * (NODE_W + H_GAP);
  const y = topY + subtreeH / 2 - NODE_H / 2;

  acc.push({
    node,
    x,
    y,
    depth,
    parentX: parentCenter?.x,
    parentY: parentCenter?.y,
    hasChildren: node.children.length > 0,
  });

  if (!node.collapsed && node.children.length > 0) {
    let cursorY = topY;
    for (const child of node.children) {
      const childH = measureSubtreeHeight(child);
      layoutMindmapTree(
        child,
        depth + 1,
        cursorY,
        { x: x + NODE_W, y: y + NODE_H / 2 },
        acc
      );
      cursorY += childH + V_GAP;
    }
  }

  return { nodes: acc, totalHeight: subtreeH };
}

function findNode(node: MindmapNode, id: string): MindmapNode | null {
  if (node.id === id) return node;
  for (const c of node.children) {
    const found = findNode(c, id);
    if (found) return found;
  }
  return null;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface MindmapToolProps {
  userName: string;
}

export const MindmapTool: React.FC<MindmapToolProps> = ({ userName }) => {
  const [docs, setDocs] = useState<MindmapDocument[]>(() => loadMindmaps());
  const [activeDocId, setActiveDocId] = useState<string>(() => loadMindmaps()[0]?.id || '');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [editingLabel, setEditingLabel] = useState('');
  const [newMapOpen, setNewMapOpen] = useState(false);
  const [newMapTitle, setNewMapTitle] = useState('');
  const [newMapDomain, setNewMapDomain] = useState<DomainId>('it');

  useEffect(() => {
    saveMindmaps(docs);
  }, [docs]);

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) || docs[0] || null,
    [docs, activeDocId]
  );

  useEffect(() => {
    if (activeDoc && (!selectedNodeId || !findNode(activeDoc.root, selectedNodeId))) {
      setSelectedNodeId(activeDoc.root.id);
    }
  }, [activeDoc, selectedNodeId]);

  const selectedNode = useMemo(
    () => (activeDoc && selectedNodeId ? findNode(activeDoc.root, selectedNodeId) : null),
    [activeDoc, selectedNodeId]
  );

  useEffect(() => {
    setEditingLabel(selectedNode?.label || '');
  }, [selectedNode?.id, selectedNode?.label]);

  const layout = useMemo(() => {
    if (!activeDoc) return { nodes: [], width: 700, height: 360 };
    const { nodes, totalHeight } = layoutMindmapTree(activeDoc.root, 0, 28);
    const maxX = nodes.reduce((m, n) => Math.max(m, n.x + NODE_W + 48), 720);
    return {
      nodes,
      width: maxX,
      height: Math.max(360, totalHeight + 56),
    };
  }, [activeDoc]);

  const patchActiveRoot = (nextRoot: MindmapNode) => {
    if (!activeDoc) return;
    const today = getTodayDateStr();
    setDocs((prev) =>
      prev.map((d) => (d.id === activeDoc.id ? { ...d, root: nextRoot, updatedAt: today } : d))
    );
  };

  const handleRenameNode = (label: string) => {
    setEditingLabel(label);
    if (!activeDoc || !selectedNodeId) return;
    patchActiveRoot(
      updateMindmapNode(activeDoc.root, selectedNodeId, (n) => ({
        ...n,
        label,
      }))
    );
  };

  const handleAddChild = () => {
    if (!activeDoc) return;
    const targetId = selectedNodeId || activeDoc.root.id;
    const newNode: MindmapNode = {
      id: createId('mmnode'),
      label: 'Ý mới',
      children: [],
    };
    patchActiveRoot(
      updateMindmapNode(activeDoc.root, targetId, (n) => ({
        ...n,
        collapsed: false,
        children: [...n.children, newNode],
      }))
    );
    setSelectedNodeId(newNode.id);
  };

  const handleAddSibling = () => {
    if (!activeDoc || !selectedNodeId || selectedNodeId === activeDoc.root.id) return;
    const newNode: MindmapNode = {
      id: createId('mmnode'),
      label: 'Nhánh ngang',
      children: [],
    };
    patchActiveRoot(addSiblingMindmapNode(activeDoc.root, selectedNodeId, newNode));
    setSelectedNodeId(newNode.id);
  };

  const handleToggleCollapse = (nodeId: string) => {
    if (!activeDoc) return;
    patchActiveRoot(
      updateMindmapNode(activeDoc.root, nodeId, (n) => ({
        ...n,
        collapsed: !n.collapsed,
      }))
    );
  };

  const handleDeleteBranch = () => {
    if (!activeDoc || !selectedNodeId || selectedNodeId === activeDoc.root.id) return;
    patchActiveRoot(deleteMindmapNode(activeDoc.root, selectedNodeId));
    setSelectedNodeId(activeDoc.root.id);
  };

  const handleCreateMindmap = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newMapTitle.trim();
    if (!title) return;
    const today = getTodayDateStr();
    const doc: MindmapDocument = {
      id: createId('mm'),
      title,
      domain: newMapDomain,
      updatedAt: today,
      root: {
        id: createId('mmroot'),
        label: title,
        children: [
          { id: createId('mmnode'), label: 'Khái niệm cốt lõi', children: [] },
          { id: createId('mmnode'), label: 'Ví dụ & Ứng dụng', children: [] },
        ],
      },
    };
    setDocs((prev) => [doc, ...prev]);
    setActiveDocId(doc.id);
    setSelectedNodeId(doc.root.id);
    setNewMapTitle('');
    setNewMapOpen(false);
  };

  const handleDeleteMindmap = () => {
    if (!activeDoc || docs.length <= 1) return;
    const remaining = docs.filter((d) => d.id !== activeDoc.id);
    setDocs(remaining);
    setActiveDocId(remaining[0]?.id || '');
  };

  const handleExportSvg = () => {
    if (!activeDoc) return;
    const paths = layout.nodes
      .filter((n) => n.parentX !== undefined && n.parentY !== undefined)
      .map((n) => {
        const sx = n.parentX!;
        const sy = n.parentY!;
        const tx = n.x;
        const ty = n.y + NODE_H / 2;
        const mx = (sx + tx) / 2;
        return `<path d="M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}" fill="none" stroke="#B8B1A6" stroke-width="1.75" />`;
      })
      .join('\n  ');

    const rects = layout.nodes
      .map((n) => {
        const isRoot = n.depth === 0;
        const fill = isRoot ? '#1C1917' : '#FFFFFF';
        const stroke = isRoot ? '#1C1917' : '#D8D3C8';
        const textColor = isRoot ? '#FAF9F6' : '#1C1917';
        const safeText = escapeXml(n.node.label.slice(0, 34));
        return `<g>
    <rect x="${n.x}" y="${n.y}" width="${NODE_W}" height="${NODE_H}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.25" />
    <text x="${n.x + 14}" y="${n.y + 26}" font-family="system-ui, sans-serif" font-size="12.5" font-weight="${isRoot ? '600' : '500'}" fill="${textColor}">${safeText}</text>
  </g>`;
      })
      .join('\n  ');

    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">
  <rect width="100%" height="100%" fill="#FAF9F6" />
  ${paths}
  ${rects}
</svg>`;

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDoc.title.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F]+/gi, '-')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!activeDoc) return null;

  const isRootSelected = selectedNode?.id === activeDoc.root.id;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#FAF9F6] dark:bg-[#141312]">
      {/* Top Bar */}
      <div className="px-4 sm:px-6 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C]" />
          <select
            value={activeDoc.id}
            onChange={(e) => setActiveDocId(e.target.value)}
            aria-label="Chọn sơ đồ tư duy"
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
          >
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {DOMAIN_MAP[d.domain].icon} {d.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setNewMapOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Sơ đồ mới</span>
          </button>

          {docs.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteMindmap}
              className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] hover:text-[#B91C1C] cursor-pointer"
              title="Xóa sơ đồ đang mở"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C] px-1">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            title="Phóng to"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            title="Vừa màn hình"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden sm:inline">Vừa màn hình</span>
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất .SVG</span>
          </button>
        </div>
      </div>

      {/* Create New Mindmap Form */}
      {newMapOpen && (
        <form
          onSubmit={handleCreateMindmap}
          className="px-4 sm:px-6 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center gap-2.5"
        >
          <input
            type="text"
            value={newMapTitle}
            onChange={(e) => setNewMapTitle(e.target.value)}
            placeholder={`Chủ đề sơ đồ mới của ${userName.toLowerCase()}...`}
            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
          />
          <select
            value={newMapDomain}
            onChange={(e) => setNewMapDomain(e.target.value as DomainId)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
          >
            {DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.icon} {d.shortLabel}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
          >
            Tạo sơ đồ
          </button>
        </form>
      )}

      {/* Selected Node Controls */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">Nhánh đang chọn:</span>
        <input
          type="text"
          value={editingLabel}
          onChange={(e) => handleRenameNode(e.target.value)}
          placeholder="Tên nhánh..."
          className="min-w-[180px] sm:w-64 px-2.5 py-1 text-xs font-medium rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
        />
        <button
          type="button"
          onClick={handleAddChild}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Nhánh con</span>
        </button>
        <button
          type="button"
          disabled={isRootSelected}
          onClick={handleAddSibling}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Nhánh ngang</span>
        </button>
        {selectedNode && selectedNode.children.length > 0 && (
          <button
            type="button"
            onClick={() => handleToggleCollapse(selectedNode.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
          >
            {selectedNode.collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{selectedNode.collapsed ? 'Mở nhánh' : 'Thu gọn'}</span>
          </button>
        )}
        <button
          type="button"
          disabled={isRootSelected}
          onClick={handleDeleteBranch}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] hover:text-[#B91C1C] disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
          <span>Xóa nhánh</span>
        </button>
      </div>

      {/* Interactive Tree Canvas */}
      <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6">
        <div
          className="relative origin-top-left transition-transform duration-150"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `scale(${zoom})`,
          }}
        >
          {/* SVG Cubic Bézier Connectors */}
          <svg
            width={layout.width}
            height={layout.height}
            className="absolute inset-0 pointer-events-none"
          >
            {layout.nodes.map((item) => {
              if (item.parentX === undefined || item.parentY === undefined) return null;
              const sx = item.parentX;
              const sy = item.parentY;
              const tx = item.x;
              const ty = item.y + NODE_H / 2;
              const mx = (sx + tx) / 2;
              return (
                <path
                  key={`edge-${item.node.id}`}
                  d={`M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`}
                  fill="none"
                  stroke="currentColor"
                  className="text-[#C8C2B6] dark:text-[#44403C]"
                  strokeWidth={1.75}
                />
              );
            })}
          </svg>

          {/* Interactive DOM Node Cards */}
          {layout.nodes.map((item) => {
            const isSelected = item.node.id === selectedNodeId;
            const isRoot = item.depth === 0;
            return (
              <div
                key={item.node.id}
                onClick={() => setSelectedNodeId(item.node.id)}
                style={{
                  left: item.x,
                  top: item.y,
                  width: NODE_W,
                  height: NODE_H,
                }}
                className={`absolute rounded-xl border px-3 flex items-center justify-between gap-2 transition-colors cursor-pointer select-none ${
                  isRoot
                    ? 'bg-[#1C1917] text-[#FAF9F6] border-[#1C1917] dark:bg-[#F2EFE9] dark:text-[#141312] dark:border-[#F2EFE9]'
                    : isSelected
                      ? 'bg-[#FFFFFF] dark:bg-[#24221F] text-[#1C1917] dark:text-[#F2EFE9] border-[#1C1917] dark:border-[#F2EFE9] ring-2 ring-[#1C1917]/15 dark:ring-[#F2EFE9]/20'
                      : 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#A8A29E]'
                }`}
              >
                <span className="text-xs font-medium truncate" title={item.node.label}>
                  {item.node.label || 'Chưa đặt tên'}
                </span>
                {item.hasChildren && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCollapse(item.node.id);
                    }}
                    className={`p-0.5 rounded shrink-0 cursor-pointer ${
                      isRoot
                        ? 'hover:bg-white/15 dark:hover:bg-black/15'
                        : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#F3F1EC] dark:hover:bg-[#2D2B28]'
                    }`}
                    title={item.node.collapsed ? 'Mở nhánh con' : 'Thu gọn nhánh con'}
                  >
                    {item.node.collapsed ? (
                      <ChevronRight className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
