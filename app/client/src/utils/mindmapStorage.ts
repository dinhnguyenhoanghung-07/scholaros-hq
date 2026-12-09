import { MindmapDocument, MindmapNode } from '../types';
import { getTodayDateStr } from './sm2';

const MINDMAP_STORAGE_KEY = 'scholaros_mindmaps_v1';

export function createSeedMindmaps(): MindmapDocument[] {
  const today = getTodayDateStr();
  return [
    {
      id: 'mm-cpp-stl',
      title: 'C++ & STL Nền tảng',
      domain: 'it',
      updatedAt: today,
      root: {
        id: 'mm-root-cpp',
        label: 'C++ & STL Trọng tâm',
        color: '#4F46E5',
        children: [
          {
            id: 'mm-cpp-1',
            label: 'Containers (Kho chứa)',
            children: [
              { id: 'mm-cpp-1a', label: 'std::vector (O(1) push_back)', children: [] },
              { id: 'mm-cpp-1b', label: 'std::unordered_map (Hash O(1))', children: [] },
              { id: 'mm-cpp-1c', label: 'std::set / map (Red-Black Tree O(log n))', children: [] },
            ],
          },
          {
            id: 'mm-cpp-2',
            label: 'Quản lý bộ nhớ & Tham chiếu',
            children: [
              { id: 'mm-cpp-2a', label: 'Tham chiếu (&) tránh copy dữ liệu lớn', children: [] },
              { id: 'mm-cpp-2b', label: 'RAII & Smart Pointers (unique_ptr)', children: [] },
            ],
          },
          {
            id: 'mm-cpp-3',
            label: 'Thuật toán STL (<algorithm>)',
            children: [
              { id: 'mm-cpp-3a', label: 'std::sort — O(n log n)', children: [] },
              { id: 'mm-cpp-3b', label: 'lower_bound / binary_search', children: [] },
            ],
          },
        ],
      },
    },
    {
      id: 'mm-discrete-math',
      title: 'Toán Rời Rạc & Đồ thị',
      domain: 'exam',
      updatedAt: today,
      root: {
        id: 'mm-root-dm',
        label: 'Toán Rời Rạc',
        color: '#D97706',
        children: [
          {
            id: 'mm-dm-1',
            label: 'Logic & Tập hợp',
            children: [
              { id: 'mm-dm-1a', label: 'Luật De Morgan: !(P && Q) ≡ !P || !Q', children: [] },
              { id: 'mm-dm-1b', label: 'Chứng minh quy nạp toán học', children: [] },
            ],
          },
          {
            id: 'mm-dm-2',
            label: 'Lý thuyết Đồ thị',
            children: [
              { id: 'mm-dm-2a', label: 'BFS (Queue) — Đường đi ngắn nhất không trọng số', children: [] },
              { id: 'mm-dm-2b', label: 'DFS (Stack/Đệ quy) — Thành phần liên thông', children: [] },
              { id: 'mm-dm-2c', label: 'Cây n đỉnh = n - 1 cạnh, không chu trình', children: [] },
            ],
          },
          {
            id: 'mm-dm-3',
            label: 'Tổ hợp & Đếm',
            children: [
              { id: 'mm-dm-3a', label: 'Hoán vị P(n) = n!', children: [] },
              { id: 'mm-dm-3b', label: 'Tổ hợp C(n, k) = n! / (k!(n-k)!)', children: [] },
            ],
          },
        ],
      },
    },
  ];
}

export function loadMindmaps(): MindmapDocument[] {
  if (typeof window === 'undefined') return createSeedMindmaps();
  try {
    const raw = window.localStorage.getItem(MINDMAP_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedMindmaps();
      window.localStorage.setItem(MINDMAP_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return createSeedMindmaps();
    return parsed as MindmapDocument[];
  } catch {
    return createSeedMindmaps();
  }
}

export function saveMindmaps(docs: MindmapDocument[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MINDMAP_STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // ignore
  }
}

export function updateMindmapNode(
  node: MindmapNode,
  targetId: string,
  updater: (n: MindmapNode) => MindmapNode
): MindmapNode {
  if (node.id === targetId) return updater(node);
  return {
    ...node,
    children: node.children.map((child) => updateMindmapNode(child, targetId, updater)),
  };
}

export function deleteMindmapNode(node: MindmapNode, targetId: string): MindmapNode {
  return {
    ...node,
    children: node.children
      .filter((child) => child.id !== targetId)
      .map((child) => deleteMindmapNode(child, targetId)),
  };
}

export function addSiblingMindmapNode(
  node: MindmapNode,
  targetId: string,
  newSibling: MindmapNode
): MindmapNode {
  const idx = node.children.findIndex((c) => c.id === targetId);
  if (idx !== -1) {
    const nextChildren = [...node.children];
    nextChildren.splice(idx + 1, 0, newSibling);
    return { ...node, children: nextChildren };
  }
  return {
    ...node,
    children: node.children.map((c) => addSiblingMindmapNode(c, targetId, newSibling)),
  };
}
