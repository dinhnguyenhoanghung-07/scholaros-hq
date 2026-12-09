import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { playSoftTap, playSuccessChime } from '../utils/audio';

export type AlgoId =
  | 'binary-search'
  | 'bubble-sort'
  | 'quick-sort'
  | 'bfs'
  | 'dfs'
  | 'stack-queue';

interface AlgoMeta {
  id: AlgoId;
  shortLabel: string;
  title: string;
  category: string;
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
}

const ALGO_LIST: AlgoMeta[] = [
  {
    id: 'binary-search',
    shortLabel: 'Binary Search',
    title: 'Tìm kiếm nhị phân (Binary Search)',
    category: 'Tìm kiếm',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    summary: 'Chia đôi không gian tìm kiếm trên mảng đã sắp xếp tăng dần sau mỗi bước so sánh.',
  },
  {
    id: 'bubble-sort',
    shortLabel: 'Bubble Sort',
    title: 'Sắp xếp nổi bọt (Bubble Sort)',
    category: 'Sắp xếp',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    summary: 'So sánh từng cặp phần tử kề nhau và đẩy giá trị lớn nhất nổi dần về cuối mảng.',
  },
  {
    id: 'quick-sort',
    shortLabel: 'Quick Sort',
    title: 'Sắp xếp nhanh (Quick Sort)',
    category: 'Sắp xếp',
    timeComplexity: 'O(n log n) TB',
    spaceComplexity: 'O(log n)',
    summary: 'Chọn chốt (pivot), phân hoạch mảng thành hai phần nhỏ hơn / lớn hơn pivot rồi đệ quy.',
  },
  {
    id: 'bfs',
    shortLabel: 'BFS Đồ thị',
    title: 'Duyệt theo chiều rộng (BFS)',
    category: 'Đồ thị',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    summary: 'Duyệt lan tỏa từng lớp khoảng cách từ đỉnh gốc bằng hàng đợi Queue (FIFO).',
  },
  {
    id: 'dfs',
    shortLabel: 'DFS Đồ thị',
    title: 'Duyệt theo chiều sâu (DFS)',
    category: 'Đồ thị',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    summary: 'Đi sâu hết nhánh hiện tại rồi quay lui bằng ngăn xếp Stack (LIFO) hoặc đệ quy.',
  },
  {
    id: 'stack-queue',
    shortLabel: 'Stack & Queue',
    title: 'Ngăn xếp (LIFO) & Hàng đợi (FIFO)',
    category: 'Cấu trúc dữ liệu',
    timeComplexity: 'O(1) / thao tác',
    spaceComplexity: 'O(n)',
    summary: 'So sánh trực tiếp cơ chế Vào sau – Ra trước (Stack) và Vào trước – Ra trước (Queue).',
  },
];

// ---- Step Data Types ----
interface BinarySearchStep {
  array: number[];
  target: number;
  left: number;
  right: number;
  mid: number | null;
  foundIndex: number | null;
  status: 'searching' | 'found' | 'not-found';
  explanation: string;
}

interface SortStep {
  array: number[];
  comparing: number[];
  swapping: number[];
  sortedIndices: number[];
  pivotIndex?: number | null;
  range?: [number, number] | null;
  explanation: string;
}

interface GraphNodeDef {
  id: number;
  label: string;
  x: number;
  y: number;
}

interface GraphStep {
  current: number | null;
  visited: number[];
  frontier: number[]; // Queue for BFS, Stack for DFS
  activeEdge: [number, number] | null;
  visitOrder: number[];
  explanation: string;
}

interface StackQueueStep {
  operation: string;
  stack: string[];
  queue: string[];
  highlightStackTop?: boolean;
  highlightQueueFront?: boolean;
  highlightQueueBack?: boolean;
  lastPoppedStack?: string | null;
  lastDequeuedQueue?: string | null;
  explanation: string;
}

// ---- Graph Definition (7-node balanced layout) ----
const GRAPH_NODES: GraphNodeDef[] = [
  { id: 0, label: 'A', x: 180, y: 42 },
  { id: 1, label: 'B', x: 90, y: 112 },
  { id: 2, label: 'C', x: 270, y: 112 },
  { id: 3, label: 'D', x: 42, y: 196 },
  { id: 4, label: 'E', x: 142, y: 196 },
  { id: 5, label: 'F', x: 232, y: 196 },
  { id: 6, label: 'G', x: 318, y: 196 },
];

const GRAPH_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
  [4, 5],
];

const GRAPH_ADJ: Record<number, number[]> = {
  0: [1, 2],
  1: [0, 3, 4],
  2: [0, 5, 6],
  3: [1],
  4: [1, 5],
  5: [2, 4],
  6: [2],
};

// ---- Step Generators ----
function generateBinarySearchSteps(arr: number[], target: number): BinarySearchStep[] {
  const steps: BinarySearchStep[] = [];
  let left = 0;
  let right = arr.length - 1;

  steps.push({
    array: arr,
    target,
    left,
    right,
    mid: null,
    foundIndex: null,
    status: 'searching',
    explanation: `Khởi tạo khoảng tìm kiếm từ chỉ số left = ${left} đến right = ${right} để tìm giá trị target = ${target}.`,
  });

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const val = arr[mid];
    steps.push({
      array: arr,
      target,
      left,
      right,
      mid,
      foundIndex: null,
      status: 'searching',
      explanation: `Tính vị trí giữa mid = ⌊(${left} + ${right}) / 2⌋ = ${mid}. So sánh a[${mid}] = ${val} với target = ${target}.`,
    });

    if (val === target) {
      steps.push({
        array: arr,
        target,
        left,
        right,
        mid,
        foundIndex: mid,
        status: 'found',
        explanation: `Tìm thấy! a[${mid}] = ${val} khớp chính xác với target = ${target}. Thuật toán dừng ngay.`,
      });
      return steps;
    }

    if (val < target) {
      const nextLeft = mid + 1;
      steps.push({
        array: arr,
        target,
        left: nextLeft,
        right,
        mid,
        foundIndex: null,
        status: 'searching',
        explanation: `Vì a[${mid}] = ${val} < ${target}, loại bỏ toàn bộ nửa bên trái [${left}..${mid}] và cập nhật left = ${nextLeft}.`,
      });
      left = nextLeft;
    } else {
      const nextRight = mid - 1;
      steps.push({
        array: arr,
        target,
        left,
        right: nextRight,
        mid,
        foundIndex: null,
        status: 'searching',
        explanation: `Vì a[${mid}] = ${val} > ${target}, loại bỏ toàn bộ nửa bên phải [${mid}..${right}] và cập nhật right = ${nextRight}.`,
      });
      right = nextRight;
    }
  }

  steps.push({
    array: arr,
    target,
    left,
    right,
    mid: null,
    foundIndex: null,
    status: 'not-found',
    explanation: `Khoảng tìm kiếm rỗng (left = ${left} > right = ${right}). Giá trị ${target} không tồn tại trong mảng.`,
  });

  return steps;
}

function generateBubbleSortSteps(initial: number[]): SortStep[] {
  const arr = [...initial];
  const n = arr.length;
  const sorted: number[] = [];
  const steps: SortStep[] = [
    {
      array: [...arr],
      comparing: [],
      swapping: [],
      sortedIndices: [],
      explanation: `Bắt đầu Bubble Sort trên mảng gồm ${n} phần tử: [${arr.join(', ')}].`,
    },
  ];

  for (let i = 0; i < n - 1; i++) {
    let swappedAny = false;
    for (let j = 0; j < n - 1 - i; j++) {
      steps.push({
        array: [...arr],
        comparing: [j, j + 1],
        swapping: [],
        sortedIndices: [...sorted],
        explanation: `Lượt ${i + 1}: So sánh cặp kề a[${j}] = ${arr[j]} và a[${j + 1}] = ${arr[j + 1]}.`,
      });

      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        swappedAny = true;
        steps.push({
          array: [...arr],
          comparing: [],
          swapping: [j, j + 1],
          sortedIndices: [...sorted],
          explanation: `Vì ${arr[j + 1]} > ${arr[j]}, hoán đổi vị trí [${j}] và [${j + 1}] để phần tử lớn hơn nổi về bên phải.`,
        });
      }
    }
    sorted.push(n - 1 - i);
    steps.push({
      array: [...arr],
      comparing: [],
      swapping: [],
      sortedIndices: [...sorted],
      explanation: `Hoàn tất lượt ${i + 1}: phần tử a[${n - 1 - i}] = ${arr[n - 1 - i]} đã cố định ở đúng vị trí cuối.`,
    });

    if (!swappedAny) {
      const allSorted = Array.from({ length: n }, (_, k) => k);
      steps.push({
        array: [...arr],
        comparing: [],
        swapping: [],
        sortedIndices: allSorted,
        explanation: `Không có lần hoán đổi nào trong lượt ${i + 1} → mảng đã sắp xếp xong sớm!`,
      });
      return steps;
    }
  }

  steps.push({
    array: [...arr],
    comparing: [],
    swapping: [],
    sortedIndices: Array.from({ length: n }, (_, k) => k),
    explanation: `Hoàn thành Bubble Sort! Mảng tăng dần: [${arr.join(', ')}].`,
  });
  return steps;
}

function generateQuickSortSteps(initial: number[]): SortStep[] {
  const arr = [...initial];
  const sortedSet = new Set<number>();
  const steps: SortStep[] = [
    {
      array: [...arr],
      comparing: [],
      swapping: [],
      sortedIndices: [],
      pivotIndex: null,
      range: [0, arr.length - 1],
      explanation: `Bắt đầu Quick Sort (phân hoạch Lomuto — chọn phần tử cuối làm chốt Pivot) trên [${arr.join(', ')}].`,
    },
  ];

  function partition(low: number, high: number): number {
    const pivot = arr[high];
    steps.push({
      array: [...arr],
      comparing: [],
      swapping: [],
      sortedIndices: Array.from(sortedSet),
      pivotIndex: high,
      range: [low, high],
      explanation: `Xét đoạn [${low}..${high}]: chọn chốt Pivot = a[${high}] = ${pivot}.`,
    });

    let i = low - 1;
    for (let j = low; j < high; j++) {
      steps.push({
        array: [...arr],
        comparing: [j, high],
        swapping: [],
        sortedIndices: Array.from(sortedSet),
        pivotIndex: high,
        range: [low, high],
        explanation: `So sánh a[${j}] = ${arr[j]} với Pivot = ${pivot}.${
          arr[j] <= pivot ? ' Nhỏ hơn hoặc bằng Pivot → đưa sang vùng trái.' : ' Lớn hơn Pivot → giữ nguyên bên phải.'
        }`,
      });

      if (arr[j] <= pivot) {
        i++;
        if (i !== j) {
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
          steps.push({
            array: [...arr],
            comparing: [],
            swapping: [i, j],
            sortedIndices: Array.from(sortedSet),
            pivotIndex: high,
            range: [low, high],
            explanation: `Hoán đổi a[${i}] và a[${j}] để mở rộng vùng phần tử ≤ ${pivot} tới chỉ số ${i}.`,
          });
        }
      }
    }

    const pivotPos = i + 1;
    if (pivotPos !== high) {
      const tmp = arr[pivotPos];
      arr[pivotPos] = arr[high];
      arr[high] = tmp;
    }
    sortedSet.add(pivotPos);
    steps.push({
      array: [...arr],
      comparing: [],
      swapping: pivotPos !== high ? [pivotPos, high] : [],
      sortedIndices: Array.from(sortedSet),
      pivotIndex: pivotPos,
      range: [low, high],
      explanation: `Đặt Pivot = ${pivot} vào đúng vị trí cố định tại chỉ số ${pivotPos}. Bên trái ≤ ${pivot}, bên phải > ${pivot}.`,
    });

    return pivotPos;
  }

  function qs(low: number, high: number) {
    if (low < high) {
      const p = partition(low, high);
      qs(low, p - 1);
      qs(p + 1, high);
    } else if (low === high) {
      sortedSet.add(low);
    }
  }

  qs(0, arr.length - 1);
  steps.push({
    array: [...arr],
    comparing: [],
    swapping: [],
    sortedIndices: Array.from({ length: arr.length }, (_, k) => k),
    pivotIndex: null,
    range: null,
    explanation: `Hoàn thành Quick Sort! Toàn bộ mảng đã được sắp xếp tăng dần: [${arr.join(', ')}].`,
  });
  return steps;
}

function generateBfsSteps(): GraphStep[] {
  const steps: GraphStep[] = [];
  const visited = new Set<number>([0]);
  const queue: number[] = [0];
  const order: number[] = [];

  steps.push({
    current: null,
    visited: [0],
    frontier: [...queue],
    activeEdge: null,
    visitOrder: [],
    explanation: 'Khởi tạo BFS từ đỉnh nguồn A: đánh dấu A đã biết và đưa A vào cuối hàng đợi Queue.',
  });

  while (queue.length > 0) {
    const u = queue.shift()!;
    order.push(u);
    const uLabel = GRAPH_NODES[u].label;

    steps.push({
      current: u,
      visited: Array.from(visited),
      frontier: [...queue],
      activeEdge: null,
      visitOrder: [...order],
      explanation: `Lấy đỉnh ${uLabel} ra khỏi đầu Queue (FIFO) để duyệt. Thứ tự duyệt hiện tại: ${order
        .map((id) => GRAPH_NODES[id].label)
        .join(' → ')}.`,
    });

    for (const v of GRAPH_ADJ[u]) {
      const vLabel = GRAPH_NODES[v].label;
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
        steps.push({
          current: u,
          visited: Array.from(visited),
          frontier: [...queue],
          activeEdge: [u, v],
          visitOrder: [...order],
          explanation: `Từ ${uLabel} thăm cạnh (${uLabel}–${vLabel}): đỉnh ${vLabel} chưa thăm → đánh dấu & đẩy ${vLabel} vào cuối Queue.`,
        });
      }
    }
  }

  steps.push({
    current: null,
    visited: Array.from(visited),
    frontier: [],
    activeEdge: null,
    visitOrder: [...order],
    explanation: `Hàng đợi Queue đã rỗng! Kết thúc BFS theo từng lớp khoảng cách: ${order
      .map((id) => GRAPH_NODES[id].label)
      .join(' → ')}.`,
  });

  return steps;
}

function generateDfsSteps(): GraphStep[] {
  const steps: GraphStep[] = [];
  const visited = new Set<number>();
  const stack: number[] = [0];
  const order: number[] = [];

  steps.push({
    current: null,
    visited: [],
    frontier: [...stack],
    activeEdge: null,
    visitOrder: [],
    explanation: 'Khởi tạo DFS từ đỉnh nguồn A: đẩy A lên đỉnh ngăn xếp Stack (LIFO).',
  });

  while (stack.length > 0) {
    const u = stack.pop()!;
    const uLabel = GRAPH_NODES[u].label;
    if (visited.has(u)) {
      steps.push({
        current: u,
        visited: Array.from(visited),
        frontier: [...stack],
        activeEdge: null,
        visitOrder: [...order],
        explanation: `Lấy ${uLabel} khỏi đỉnh Stack, nhưng ${uLabel} đã được thăm trước đó → bỏ qua.`,
      });
      continue;
    }

    visited.add(u);
    order.push(u);
    steps.push({
      current: u,
      visited: Array.from(visited),
      frontier: [...stack],
      activeEdge: null,
      visitOrder: [...order],
      explanation: `Pop đỉnh ${uLabel} từ đỉnh Stack và đánh dấu đã thăm. Thứ tự DFS: ${order
        .map((id) => GRAPH_NODES[id].label)
        .join(' → ')}.`,
    });

    // Push neighbors in reverse so alphabetical neighbor is popped first
    const neighbors = [...GRAPH_ADJ[u]].reverse();
    for (const v of neighbors) {
      if (!visited.has(v)) {
        stack.push(v);
        const vLabel = GRAPH_NODES[v].label;
        steps.push({
          current: u,
          visited: Array.from(visited),
          frontier: [...stack],
          activeEdge: [u, v],
          visitOrder: [...order],
          explanation: `Đỉnh kề ${vLabel} của ${uLabel} chưa thăm → đẩy ${vLabel} lên đỉnh Stack để đi sâu tiếp.`,
        });
      }
    }
  }

  steps.push({
    current: null,
    visited: Array.from(visited),
    frontier: [],
    activeEdge: null,
    visitOrder: [...order],
    explanation: `Stack đã rỗng! Kết thúc duyệt DFS theo chiều sâu: ${order
      .map((id) => GRAPH_NODES[id].label)
      .join(' → ')}.`,
  });

  return steps;
}

function generateStackQueueSteps(): StackQueueStep[] {
  return [
    {
      operation: 'Khởi tạo',
      stack: [],
      queue: [],
      explanation: 'Cả Stack (Ngăn xếp — LIFO) và Queue (Hàng đợi — FIFO) đều đang rỗng.',
    },
    {
      operation: 'Push / Enqueue "10"',
      stack: ['10'],
      queue: ['10'],
      highlightStackTop: true,
      highlightQueueBack: true,
      explanation: 'Đưa phần tử 10 vào cả hai cấu trúc: nằm ở đỉnh Stack và ở đầu/cuối Queue.',
    },
    {
      operation: 'Push / Enqueue "25"',
      stack: ['10', '25'],
      queue: ['10', '25'],
      highlightStackTop: true,
      highlightQueueBack: true,
      explanation: 'Đưa phần tử 25 vào: chồng lên đỉnh Stack (Top = 25), và xếp sau 10 ở cuối Queue (Back = 25).',
    },
    {
      operation: 'Push / Enqueue "42"',
      stack: ['10', '25', '42'],
      queue: ['10', '25', '42'],
      highlightStackTop: true,
      highlightQueueBack: true,
      explanation: 'Đưa phần tử 42 vào: Top của Stack là 42; trong Queue, 10 vẫn đứng đầu (Front = 10) chờ ra trước.',
    },
    {
      operation: 'Pop (Stack) & Dequeue (Queue)',
      stack: ['10', '25'],
      queue: ['25', '42'],
      lastPoppedStack: '42',
      lastDequeuedQueue: '10',
      highlightStackTop: true,
      highlightQueueFront: true,
      explanation:
        'Điểm khác biệt cốt lõi! Stack lấy 42 (vào sau ra trước — LIFO), còn Queue lấy 10 (vào trước ra trước — FIFO).',
    },
    {
      operation: 'Push / Enqueue "99"',
      stack: ['10', '25', '99'],
      queue: ['25', '42', '99'],
      highlightStackTop: true,
      highlightQueueBack: true,
      explanation: 'Đưa 99 vào: 99 lập tức chiếm đỉnh Stack (sẽ ra kế tiếp), còn trong Queue 99 phải xếp cuối hàng.',
    },
    {
      operation: 'Pop (Stack) & Dequeue (Queue)',
      stack: ['10', '25'],
      queue: ['42', '99'],
      lastPoppedStack: '99',
      lastDequeuedQueue: '25',
      highlightStackTop: true,
      highlightQueueFront: true,
      explanation:
        'Stack lập tức pop 99 vừa vào, trong khi Queue phục vụ đúng thứ tự công bằng nên dequeue 25.',
    },
  ];
}

const DEFAULT_BS_ARRAY = [3, 8, 12, 19, 25, 31, 42, 56, 70];
const DEFAULT_SORT_ARRAY = [38, 14, 52, 23, 9, 45, 31];

function makeRandomSortArray(): number[] {
  const pool = new Set<number>();
  while (pool.size < 7) {
    pool.add(Math.floor(Math.random() * 54) + 8);
  }
  return Array.from(pool);
}

interface AlgorithmVisualizerProps {
  initialAlgo?: AlgoId;
  compact?: boolean;
}

export const AlgorithmVisualizer: React.FC<AlgorithmVisualizerProps> = ({
  initialAlgo = 'binary-search',
  compact = false,
}) => {
  const [algo, setAlgo] = useState<AlgoId>(initialAlgo);
  const [bsTarget, setBsTarget] = useState<number>(31);
  const [sortSeed, setSortSeed] = useState<number[]>(DEFAULT_SORT_ARRAY);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  // Speed multiplier from 0.5x to 2.5x (base 850ms at 1.0x)
  const [speedMult, setSpeedMult] = useState<number>(1.0);

  // Sync if caller switches initialAlgo (e.g., switching subject)
  useEffect(() => {
    setAlgo(initialAlgo);
    setStepIdx(0);
    setIsPlaying(false);
  }, [initialAlgo]);

  const stepDelayMs = Math.round(850 / speedMult);

  const bsSteps = useMemo(() => generateBinarySearchSteps(DEFAULT_BS_ARRAY, bsTarget), [bsTarget]);
  const bubbleSteps = useMemo(() => generateBubbleSortSteps(sortSeed), [sortSeed]);
  const quickSteps = useMemo(() => generateQuickSortSteps(sortSeed), [sortSeed]);
  const bfsSteps = useMemo(() => generateBfsSteps(), []);
  const dfsSteps = useMemo(() => generateDfsSteps(), []);
  const sqSteps = useMemo(() => generateStackQueueSteps(), []);

  const totalSteps = useMemo(() => {
    switch (algo) {
      case 'binary-search':
        return bsSteps.length;
      case 'bubble-sort':
        return bubbleSteps.length;
      case 'quick-sort':
        return quickSteps.length;
      case 'bfs':
        return bfsSteps.length;
      case 'dfs':
        return dfsSteps.length;
      case 'stack-queue':
        return sqSteps.length;
    }
  }, [algo, bsSteps.length, bubbleSteps.length, quickSteps.length, bfsSteps.length, dfsSteps.length, sqSteps.length]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, totalSteps - 1));
  const currentMeta = ALGO_LIST.find((a) => a.id === algo) || ALGO_LIST[0];

  // Auto-play timer
  useEffect(() => {
    if (!isPlaying) return;
    if (safeStepIdx >= totalSteps - 1) {
      setIsPlaying(false);
      playSuccessChime();
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
    }, stepDelayMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeStepIdx, totalSteps, stepDelayMs]);

  const handleSelectAlgo = (next: AlgoId) => {
    playSoftTap();
    setAlgo(next);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    playSoftTap();
    if (!isPlaying && safeStepIdx >= totalSteps - 1) {
      setStepIdx(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handlePrev = () => {
    playSoftTap();
    setIsPlaying(false);
    setStepIdx((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    playSoftTap();
    setIsPlaying(false);
    setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
  };

  const handleReset = () => {
    playSoftTap();
    setIsPlaying(false);
    setStepIdx(0);
  };

  const handleShuffleSort = () => {
    playSoftTap();
    setIsPlaying(false);
    setStepIdx(0);
    setSortSeed(makeRandomSortArray());
  };

  // Current Vietnamese explanation text
  const currentExplanation = useMemo(() => {
    if (algo === 'binary-search') return bsSteps[safeStepIdx]?.explanation || '';
    if (algo === 'bubble-sort') return bubbleSteps[safeStepIdx]?.explanation || '';
    if (algo === 'quick-sort') return quickSteps[safeStepIdx]?.explanation || '';
    if (algo === 'bfs') return bfsSteps[safeStepIdx]?.explanation || '';
    if (algo === 'dfs') return dfsSteps[safeStepIdx]?.explanation || '';
    return sqSteps[safeStepIdx]?.explanation || '';
  }, [algo, safeStepIdx, bsSteps, bubbleSteps, quickSteps, bfsSteps, dfsSteps, sqSteps]);

  return (
    <div
      className={`rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden shadow-[0_1px_4px_rgba(28,25,23,0.04)] ${
        compact ? '' : ''
      }`}
    >
      {/* Top Header & Algorithm Selector */}
      <div className="px-4 sm:px-6 py-4 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#161513] space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
              Mô phỏng thuật toán từng bước · {currentMeta.category}
            </p>
            <h2 className="mt-0.5 text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {currentMeta.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
              {currentMeta.summary}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono tabular-nums">
            <div className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
              <span className="text-[#8A837A]">Thời gian: </span>
              <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {currentMeta.timeComplexity}
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
              <span className="text-[#8A837A]">Bộ nhớ: </span>
              <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {currentMeta.spaceComplexity}
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Algorithm Picker */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chọn thuật toán mô phỏng">
          {ALGO_LIST.map((item) => {
            const active = algo === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectAlgo(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                    : 'border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#5E5851] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Visualization Canvas */}
      <div className="p-4 sm:p-6 space-y-5">
        {/* Contextual Quick Parameters per Algorithm */}
        {algo === 'binary-search' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#44403C] dark:text-[#D6D1C8]">
                <Search className="w-3.5 h-3.5" />
                <span>Giá trị cần tìm (target):</span>
              </span>
              {[12, 31, 70, 20].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setBsTarget(val);
                    setStepIdx(0);
                    setIsPlaying(false);
                  }}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                    bsTarget === val
                      ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-[#141312] font-semibold'
                      : 'border border-[#E6E2DA] dark:border-[#2D2B28] text-[#5E5851] dark:text-[#A8A29E] hover:border-[#1C1917]'
                  }`}
                >
                  {val}
                  {val === 20 ? ' (không có)' : ''}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
              <span>Nhập số khác:</span>
              <input
                type="number"
                value={bsTarget}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v)) {
                    setBsTarget(v);
                    setStepIdx(0);
                    setIsPlaying(false);
                  }
                }}
                className="w-20 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-xs tabular-nums text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </label>
          </div>
        )}

        {(algo === 'bubble-sort' || algo === 'quick-sort') && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />
                <span>Đang so sánh</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" />
                <span>Hoán đổi (⇄)</span>
              </span>
              {algo === 'quick-sort' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" />
                  <span>Chốt Pivot</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" />
                <span>Đã cố định (✓)</span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleShuffleSort}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Trộn mảng mới</span>
            </button>
          </div>
        )}

        {/* --- VISUALIZER 1: BINARY SEARCH --- */}
        {algo === 'binary-search' && (() => {
          const st = bsSteps[safeStepIdx];
          if (!st) return null;
          return (
            <div className="py-4 space-y-5">
              <div className="overflow-x-auto pb-2">
                <div className="flex items-end justify-center gap-2 min-w-[520px] px-2 pt-7">
                  {st.array.map((val, idx) => {
                    const outOfRange = idx < st.left || idx > st.right;
                    const isMid = st.mid === idx;
                    const isFound = st.foundIndex === idx;
                    const isLeft = st.left === idx;
                    const isRight = st.right === idx;

                    let boxClass =
                      'border-[#D6D1C8] dark:border-[#3A3733] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]';
                    if (isFound) {
                      boxClass =
                        'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/40';
                    } else if (isMid) {
                      boxClass =
                        'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200 ring-2 ring-amber-500/35';
                    } else if (outOfRange) {
                      boxClass =
                        'border-dashed border-[#E6E2DA] dark:border-[#2A2825] bg-[#F5F3EE]/50 dark:bg-[#161513] text-[#A8A29E] dark:text-[#57534E] opacity-55';
                    }

                    return (
                      <div key={idx} className="flex flex-col items-center gap-1.5 w-14 relative">
                        {/* Top MID / FOUND badge */}
                        <div className="h-5 flex items-center justify-center">
                          {isFound ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-mono font-semibold">
                              <Check className="w-2.5 h-2.5" />
                              FOUND
                            </span>
                          ) : isMid ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-600 text-white text-[10px] font-mono font-semibold">
                              MID
                            </span>
                          ) : null}
                        </div>

                        <div
                          className={`w-13 h-13 rounded-xl border-2 flex items-center justify-center font-mono text-base font-semibold tabular-nums transition-all duration-200 ${boxClass}`}
                        >
                          {val}
                        </div>

                        <span className="text-[11px] font-mono tabular-nums text-[#8A837A]">
                          [{idx}]
                        </span>

                        {/* Bottom L / R pointer tags */}
                        <div className="h-5 flex items-center justify-center gap-1">
                          {isLeft && (
                            <span className="px-1.5 py-0.5 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[10px] font-mono font-semibold">
                              L
                            </span>
                          )}
                          {isRight && (
                            <span className="px-1.5 py-0.5 rounded bg-[#57534E] text-[#FAF9F6] dark:bg-[#A8A29E] dark:text-[#141312] text-[10px] font-mono font-semibold">
                              R
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* --- VISUALIZER 2 & 3: BUBBLE SORT & QUICK SORT --- */}
        {(algo === 'bubble-sort' || algo === 'quick-sort') && (() => {
          const st = algo === 'bubble-sort' ? bubbleSteps[safeStepIdx] : quickSteps[safeStepIdx];
          if (!st) return null;
          const maxVal = Math.max(...st.array, 1);
          return (
            <div className="py-3">
              <div className="h-56 px-2 sm:px-6 flex items-end justify-center gap-2.5 sm:gap-4 border-b border-[#EFECE6] dark:border-[#262422] pb-2">
                {st.array.map((val, idx) => {
                  const isComparing = st.comparing.includes(idx);
                  const isSwapping = st.swapping.includes(idx);
                  const isSorted = st.sortedIndices.includes(idx);
                  const isPivot = st.pivotIndex === idx;
                  const inRange =
                    !st.range || (idx >= st.range[0] && idx <= st.range[1]);
                  const heightPct = Math.max(18, Math.round((val / maxVal) * 100));

                  let barCls = 'bg-[#D6D1C8] dark:bg-[#3F3B36] text-[#1C1917] dark:text-[#F2EFE9]';
                  let tagText = '';
                  if (isSwapping) {
                    barCls = 'bg-rose-500 text-white shadow-sm';
                    tagText = '⇄';
                  } else if (isPivot) {
                    barCls = 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm';
                    tagText = 'PIVOT';
                  } else if (isComparing) {
                    barCls = 'bg-amber-500 text-[#1C1917] shadow-sm';
                    tagText = 'SO SÁNH';
                  } else if (isSorted) {
                    barCls = 'bg-emerald-600 dark:bg-emerald-500 text-white';
                    tagText = '✓';
                  } else if (!inRange) {
                    barCls = 'bg-[#EAE6DE] dark:bg-[#262422] text-[#A8A29E] opacity-55';
                  }

                  return (
                    <div
                      key={idx}
                      className="flex-1 max-w-[68px] h-full flex flex-col items-center justify-end gap-1.5"
                    >
                      <span className="h-4 text-[10px] font-mono font-semibold text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap">
                        {tagText}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                        {val}
                      </span>
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${barCls}`}
                        style={{ height: `${Math.round(heightPct * 0.72)}%` }}
                      />
                      <span className="text-[11px] font-mono tabular-nums text-[#8A837A]">
                        [{idx}]
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* --- VISUALIZER 4 & 5: BFS & DFS GRAPH TRAVERSAL --- */}
        {(algo === 'bfs' || algo === 'dfs') && (() => {
          const st = algo === 'bfs' ? bfsSteps[safeStepIdx] : dfsSteps[safeStepIdx];
          if (!st) return null;
          const isBfs = algo === 'bfs';

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* SVG Graph Canvas */}
              <div className="lg:col-span-7 rounded-xl border border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#141312] p-3">
                <svg
                  viewBox="0 0 360 235"
                  className="w-full h-auto max-h-[250px]"
                  role="img"
                  aria-label={`Đồ thị minh họa thuật toán ${isBfs ? 'BFS' : 'DFS'}`}
                >
                  {/* Edges */}
                  {GRAPH_EDGES.map(([u, v], idx) => {
                    const nu = GRAPH_NODES[u];
                    const nv = GRAPH_NODES[v];
                    const isActive =
                      st.activeEdge &&
                      ((st.activeEdge[0] === u && st.activeEdge[1] === v) ||
                        (st.activeEdge[0] === v && st.activeEdge[1] === u));
                    return (
                      <line
                        key={idx}
                        x1={nu.x}
                        y1={nu.y}
                        x2={nv.x}
                        y2={nv.y}
                        stroke={isActive ? '#D97706' : '#C8C2B6'}
                        strokeWidth={isActive ? 3.5 : 2}
                        strokeDasharray={isActive ? 'none' : undefined}
                        className="transition-all duration-200 dark:opacity-80"
                      />
                    );
                  })}

                  {/* Nodes */}
                  {GRAPH_NODES.map((node) => {
                    const isCurrent = st.current === node.id;
                    const isInFrontier = st.frontier.includes(node.id);
                    const isVisited = st.visited.includes(node.id);
                    const visitPos = st.visitOrder.indexOf(node.id);

                    let fill = '#FFFFFF';
                    let stroke = '#A8A29E';
                    let textFill = '#1C1917';

                    if (isCurrent) {
                      fill = '#D97706';
                      stroke = '#92400E';
                      textFill = '#FFFFFF';
                    } else if (visitPos >= 0) {
                      fill = '#15803D';
                      stroke = '#166534';
                      textFill = '#FFFFFF';
                    } else if (isInFrontier) {
                      fill = '#4F46E5';
                      stroke = '#3730A3';
                      textFill = '#FFFFFF';
                    } else if (isVisited) {
                      fill = '#E0E7FF';
                      stroke = '#4F46E5';
                      textFill = '#1E1B4B';
                    }

                    return (
                      <g key={node.id}>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isCurrent ? 22 : 19}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isCurrent ? 3 : 2}
                          className="transition-all duration-200"
                        />
                        <text
                          x={node.x}
                          y={node.y + 5}
                          textAnchor="middle"
                          fill={textFill}
                          fontSize="13"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {node.label}
                        </text>
                        {visitPos >= 0 && (
                          <g>
                            <circle cx={node.x + 16} cy={node.y - 16} r={9} fill="#1C1917" />
                            <text
                              x={node.x + 16}
                              y={node.y - 13}
                              textAnchor="middle"
                              fill="#FAF9F6"
                              fontSize="9"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {visitPos + 1}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Explicit Legend */}
                <div className="mt-2 pt-2 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
                    <span>Đang xét</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" />
                    <span>{isBfs ? 'Trong Queue' : 'Trong Stack'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block" />
                    <span>Đã duyệt (kèm số thứ tự)</span>
                  </span>
                </div>
              </div>

              {/* Right Structure Panel: Queue / Stack + Visit Order */}
              <div className="lg:col-span-5 space-y-3">
                <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    <span className="inline-flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>{isBfs ? 'Hàng đợi Queue (Đầu → Cuối)' : 'Ngăn xếp Stack (Đáy → Đỉnh)'}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#8A837A] tabular-nums">
                      {st.frontier.length} phần tử
                    </span>
                  </div>
                  <div className="min-h-[44px] flex flex-wrap items-center gap-1.5">
                    {st.frontier.length === 0 ? (
                      <span className="text-xs italic text-[#8A837A]">(Trống)</span>
                    ) : (
                      st.frontier.map((id, i) => {
                        const isNextOut = isBfs ? i === 0 : i === st.frontier.length - 1;
                        return (
                          <span
                            key={`${id}-${i}`}
                            className={`px-2.5 py-1 rounded-lg font-mono text-xs font-semibold ${
                              isNextOut
                                ? 'bg-indigo-600 text-white'
                                : 'border border-[#D6D1C8] dark:border-[#3A3733] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]'
                            }`}
                          >
                            {GRAPH_NODES[id].label}
                            {isNextOut ? (isBfs ? ' · Front' : ' · Top') : ''}
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
                  <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Thứ tự đỉnh đã duyệt ({st.visitOrder.length}/{GRAPH_NODES.length})
                  </p>
                  <div className="min-h-[34px] flex flex-wrap items-center gap-1.5">
                    {st.visitOrder.length === 0 ? (
                      <span className="text-xs italic text-[#8A837A]">Chưa duyệt đỉnh nào</span>
                    ) : (
                      st.visitOrder.map((id, i) => (
                        <React.Fragment key={id}>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-700/12 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-mono text-xs font-semibold">
                            {GRAPH_NODES[id].label}
                          </span>
                          {i < st.visitOrder.length - 1 && (
                            <span className="text-xs text-[#8A837A]">→</span>
                          )}
                        </React.Fragment>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* --- VISUALIZER 6: STACK (LIFO) vs QUEUE (FIFO) --- */}
        {algo === 'stack-queue' && (() => {
          const st = sqSteps[safeStepIdx];
          if (!st) return null;
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F5F3EE] dark:bg-[#24221F] border border-[#E6E2DA] dark:border-[#34322E] text-xs font-mono font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Thao tác: {st.operation}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Stack Box */}
                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Stack (Ngăn xếp — LIFO)</span>
                      </h3>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        Vào sau, ra trước (Push / Pop ở Đỉnh)
                      </p>
                    </div>
                    {st.lastPoppedStack && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 font-mono text-[11px] font-semibold">
                        Popped: {st.lastPoppedStack}
                      </span>
                    )}
                  </div>

                  <div className="min-h-[156px] flex flex-col-reverse items-center justify-start gap-2 p-3 rounded-lg border-2 border-t-0 border-[#C8C2B6] dark:border-[#3A3733] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                    {st.stack.length === 0 ? (
                      <span className="my-auto text-xs italic text-[#8A837A]">Stack rỗng</span>
                    ) : (
                      st.stack.map((val, idx) => {
                        const isTop = idx === st.stack.length - 1;
                        return (
                          <div
                            key={`${val}-${idx}`}
                            className={`w-full max-w-[200px] px-3 py-2 rounded-lg border font-mono text-sm font-semibold flex items-center justify-between transition-all ${
                              isTop && st.highlightStackTop
                                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200'
                                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                            }`}
                          >
                            <span>{val}</span>
                            {isTop && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-600 text-white">
                                TOP
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Queue Box */}
                <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5">
                        <ArrowLeftRight className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <span>Queue (Hàng đợi — FIFO)</span>
                      </h3>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        Vào ở cuối (Back), ra ở đầu (Front)
                      </p>
                    </div>
                    {st.lastDequeuedQueue && (
                      <span className="px-2 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-semibold">
                        Dequeued: {st.lastDequeuedQueue}
                      </span>
                    )}
                  </div>

                  <div className="min-h-[156px] flex flex-col justify-center gap-2 p-3 rounded-lg border-y-2 border-[#C8C2B6] dark:border-[#3A3733] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#8A837A]">
                      <span>← Ra (Front / Dequeue)</span>
                      <span>Vào (Back / Enqueue) ←</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 flex-wrap py-3">
                      {st.queue.length === 0 ? (
                        <span className="text-xs italic text-[#8A837A]">Queue rỗng</span>
                      ) : (
                        st.queue.map((val, idx) => {
                          const isFront = idx === 0;
                          const isBack = idx === st.queue.length - 1;
                          const hl =
                            (isFront && st.highlightQueueFront) ||
                            (isBack && st.highlightQueueBack);
                          return (
                            <div
                              key={`${val}-${idx}`}
                              className={`min-w-[68px] px-3 py-2.5 rounded-lg border font-mono text-sm font-semibold text-center transition-all ${
                                hl
                                  ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-200'
                                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                              }`}
                            >
                              <div>{val}</div>
                              <div className="text-[9px] font-normal text-[#8A837A] mt-0.5">
                                {isFront && isBack
                                  ? 'FRONT/BACK'
                                  : isFront
                                    ? 'FRONT'
                                    : isBack
                                      ? 'BACK'
                                      : '·'}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Live Vietnamese Step Explanation Box */}
        <div className="p-3.5 sm:p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Giải thích trực quan (Tiếng Việt)
            </span>
            <span className="font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
              Bước {safeStepIdx + 1} / {totalSteps}
            </span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-[#292524] dark:text-[#E5E0D8]">
            {currentExplanation}
          </p>
        </div>

        {/* Step Scrubber & Playback Controls */}
        <div className="space-y-3 pt-1">
          {/* Interactive Step Progress Scrubber */}
          <div className="flex items-center gap-3">
            <label htmlFor="algo-step-scrubber" className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C] whitespace-nowrap">
              Tiến trình:
            </label>
            <input
              id="algo-step-scrubber"
              type="range"
              min={0}
              max={Math.max(0, totalSteps - 1)}
              step={1}
              value={safeStepIdx}
              onChange={(e) => {
                setIsPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              className="flex-1 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
            />
            <span className="text-[11px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C] w-14 text-right">
              {Math.round(((safeStepIdx + 1) / Math.max(1, totalSteps)) * 100)}%
            </span>
          </div>

          {/* Transport Buttons + Speed Slider */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isPlaying ? 'Tạm dừng' : safeStepIdx >= totalSteps - 1 ? 'Chạy lại' : 'Chạy tự động'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrev}
                disabled={safeStepIdx <= 0}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Bước trước</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={safeStepIdx >= totalSteps - 1}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-40 cursor-pointer"
              >
                <span>Bước tiếp</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                title="Đưa về bước đầu tiên"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
            </div>

            {/* Speed Slider with Explicit Label, Multiplier & Delay Unit */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
              <label
                htmlFor="algo-speed-slider"
                className="text-xs text-[#44403C] dark:text-[#D6D1C8] whitespace-nowrap"
              >
                Tốc độ:
              </label>
              <input
                id="algo-speed-slider"
                type="range"
                min={0.5}
                max={2.5}
                step={0.25}
                value={speedMult}
                onChange={(e) => setSpeedMult(Number(e.target.value))}
                className="w-24 sm:w-28 accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
              />
              <span className="font-mono text-[11px] tabular-nums text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap">
                {speedMult.toFixed(2).replace(/\.00$/, '.0')}x · {stepDelayMs}ms
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
