import { CATALOG_LESSON_SUMMARIES } from '../data/catalogIndex.generated';
import {
  DomainId,
  ExamCountdown,
  FlashcardDeck,
  LibraryResource,
  MistakeItem,
  Note,
  Quiz,
  StudyTask,
  SubjectItem,
} from '../types';

const SUBJECTS_LS_KEY = 'scholaros_subjects_v1';
const CURRICULUM_DONE_LS_KEY = 'scholaros_curriculum_done_v1';
export const CURRICULUM_DONE_DATES_LS_KEY = 'scholaros_curriculum_done_dates_v1';
export const LESSON_PROGRESS_LS_KEY = 'scholaros_lesson_progress_v1';

export function createSeedSubjects(): SubjectItem[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'subj-cpp',
      name: 'Lập trình C++ & Thuật toán',
      code: 'CS101',
      credits: 3,
      targetGrade: 'A (9.0+)',
      instructorOrDesc: 'Tư duy thuật toán, con trỏ, STL (vector/map/set) & tối ưu độ phức tạp',
      domain: 'it',
      colorToken: 'indigo',
      icon: '💻',
      curriculumTrackId: 'cpp',
      matchKeywords: ['c++', 'cpp', 'stl', 'con trỏ', 'pointer', 'vector', 'unordered_map', 'thuật toán', 'two sum', 'gcc'],
      customLessons: [],
      cheatSheetMarkdown: `# Bảng tra nhanh C++17 & STL

## 1. Độ phức tạp cấu trúc STL hay dùng
| Cấu trúc | Tìm kiếm | Chèn / Xóa | Ghi chú dùng thi |
| --- | --- | --- | --- |
| \`std::vector\` | O(1) theo chỉ số | O(1) amortized cuối | Dùng mặc định thay mảng tĩnh |
| \`std::unordered_map\` | O(1) trung bình | O(1) trung bình | Đếm tần suất, Two Sum |
| \`std::map\` / \`std::set\` | O(log n) | O(log n) | Giữ khóa tăng dần, \`lower_bound\` |
| \`std::priority_queue\` | O(1) đỉnh heap | O(log n) | Dijkstra, Top-K |

## 2. Khung I/O nhanh cho bài tập thuật toán
\`\`\`cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // Code giải thuật tại đây
    return 0;
}
\`\`\`

## 3. Lưu ý tránh lỗi phổ biến
- Dùng \`long long\` khi tổng hoặc tích có thể vượt \`2 * 10^9\`.
- Truyền \`const vector<int>&\` vào hàm để tránh copy tốn O(N).`,
      createdAt: today,
    },
    {
      id: 'subj-calculus',
      name: 'Toán Cao Cấp',
      code: 'MATH101',
      credits: 3,
      targetGrade: '9.0+ (A)',
      instructorOrDesc: '6 chương C01–C06 (38 mục): Lượng giác, 1 biến, 2 biến, TP kép, PTVP & Ma trận',
      domain: 'exam',
      colorToken: 'amber',
      icon: '📐',
      curriculumTrackId: 'calculus',
      matchKeywords: ['toán cao cấp', 'giải tích', 'lượng giác', 'đạo hàm', 'vi phân', 'nguyên hàm', 'tích phân kép', 'phương trình vi phân', 'newton', 'ma trận', 'định thức', 'cramer', 'gauss', 'casio'],
      customLessons: [],
      cheatSheetMarkdown: `# Công thức cốt lõi Toán Cao Cấp (6 chương C01–C06)

## C01 · Lượng giác (bỏ tổng 2π; nhân ba chỉ sin, cos)
- $a + k\\pi$: $\\sin(a+k\\pi)=(-1)^k\\sin a$, $\\cos(a+k\\pi)=(-1)^k\\cos a$, $\\tan(a+k\\pi)=\\tan a$ ($\\cos a\\neq 0$).
- $\\cos 2a = \\cos^2 a - \\sin^2 a = 2\\cos^2 a - 1 = 1 - 2\\sin^2 a$.
- $\\sin^2 a = \\frac{1-\\cos 2a}{2}$, $\\cos^2 a = \\frac{1+\\cos 2a}{2}$, $\\sin^3 a = \\frac{3\\sin a - \\sin 3a}{4}$, $\\cos^3 a = \\frac{3\\cos a + \\cos 3a}{4}$.
- $\\sin a \\sin b = \\frac{1}{2}[\\cos(a-b) - \\cos(a+b)]$ (chú ý thứ tự $a - b$!).

## C02 · Hàm số một biến
- $\\int \\frac{dx}{x} = \\ln|x| + C$, $\\int u\\,dv = uv - \\int v\\,du$ (LIATE), đổi biến nhớ **đổi cận**.
- Xấp xỉ: $f(x_0+\\Delta x) \\approx f(x_0) + f'(x_0)\\Delta x$; Thể tích quanh $Ox$: $V = \\pi\\int_a^b |f^2 - g^2|\\,dx$.

## C03 · Hàm số hai biến (không đặt tích phân kép ở đây)
- Biên nét liền ($\\le, \\ge$) vs nét đứt ($<, >$); Schwarz ($z''_{xy}, z''_{yx}$ liên tục): $z''_{xy} = z''_{yx}$.

## C04 · Tích phân kép
- Cực: $dA = r\\,dr\\,d\\theta$; tròn lệch $x^2+y^2\\le 2ax$: $\\theta\\in[-\\frac{\\pi}{2},\\frac{\\pi}{2}]$; $\\le 2ay$: $\\theta\\in[0,\\pi]$.

## C05 · Phương trình vi phân
- **9.2.2 (Phân ly):** Xét $f(y)=0$ trước khi chia!
- **9.2.3 (Tuyến tính):** Chia $a(x)$, $P'=p$, $A=e^{-P}$ ($A'=-pA$), $B=\\int q/A\\,dx$, $y=[B+C]A$.
- **9.2.4 (Toàn phần):** $M_y=N_x$ ($M,N\\in C^1$ đơn liên), $F=\\int Mdx+\\varphi(y)$, chốt $F(x,y)=C$.
- **9.3 [GV bổ sung]:** $T'=-k(T-T_m)\\implies T(t)=T_m+(T_0-T_m)e^{-kt}$.

## C06 · Ma trận (gồm 6.9.6 ứng dụng)
- $(AB)^T=B^TA^T$, $(AB)^{-1}=B^{-1}A^{-1}$, $\\det(kA)=k^n\\det(A)$; $AX=B\\Rightarrow A^{-1}B$, $XA=B\\Rightarrow BA^{-1}$.
- Chỉ dùng BĐSC **theo hàng** trên $[A\\mid B]$ và $[A\\mid I]$.`,
      createdAt: today,
    },
    {
      id: 'subj-discrete',
      name: 'Toán Rời Rạc & Đồ thị',
      code: 'MATH201',
      credits: 3,
      targetGrade: 'A (8.5+)',
      instructorOrDesc: 'Logic mệnh đề, Tổ hợp, Quy nạp & Thuật toán BFS / DFS / Dijkstra',
      domain: 'exam',
      colorToken: 'violet',
      icon: '🕸️',
      curriculumTrackId: 'discrete',
      matchKeywords: ['toán rời rạc', 'đồ thị', 'graph', 'bfs', 'dfs', 'dijkstra', 'tổ hợp', 'logic', 'quy nạp', 'chỉnh hợp'],
      customLessons: [],
      cheatSheetMarkdown: `# Đề cương Toán Rời Rạc & Lý thuyết Đồ thị

## 1. Logic & De Morgan
- Phủ định kéo theo: $\\neg(P \\Rightarrow Q) \\equiv P \\land \\neg Q$
- Đảo ngược đối lập (Contrapositive): $(P \\Rightarrow Q) \\equiv (\\neg Q \\Rightarrow \\neg P)$
- De Morgan: $\\neg(P \\land Q) \\equiv \\neg P \\lor \\neg Q$

## 2. Đếm tổ hợp & Nhị thức Newton
$$(a + b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^k$$

| Dạng | Không lặp | Có lặp |
| --- | --- | --- |
| Hoán vị $n$ phần tử | $n!$ | $\\frac{n!}{n_1!n_2!\\dots}$ |
| Chỉnh hợp $A_n^k$ | $\\frac{n!}{(n-k)!}$ | $n^k$ |
| Tổ hợp $\\binom{n}{k}$ | $\\frac{n!}{k!(n-k)!}$ | $\\binom{n+k-1}{k}$ |

## 3. Đồ thị & Định lý Bắt tay
$$\\sum_{v \\in V} \\deg(v) = 2|E|$$
- Đường đi ngắn nhất **không trọng số**: **BFS** — $O(|V| + |E|)$.
- Kiểm tra chu trình / thành phần liên thông: **DFS** — $O(|V| + |E|)$.
- Đường đi ngắn nhất **trọng số không âm**: **Dijkstra** — $O((|V| + |E|)\\log |V|)$.`,
      createdAt: today,
    },
    {
      id: 'subj-web',
      name: 'Lập trình Web & Hệ thống',
      code: 'WEB202',
      credits: 3,
      targetGrade: 'A+ (9.5)',
      instructorOrDesc: 'HTML5/CSS3, JavaScript Event Loop, TypeScript, React Hooks, REST API & PostgreSQL B-Tree',
      domain: 'it',
      colorToken: 'slate',
      icon: '🌐',
      curriculumTrackId: 'web',
      matchKeywords: ['javascript', 'typescript', 'react', 'event loop', 'closure', 'debounce', 'postgresql', 'b-tree', 'sql', 'http', 'ddia', 'web', 'hệ thống', 'html', 'css'],
      customLessons: [],
      cheatSheetMarkdown: `# Cheat Sheet Web, TypeScript & PostgreSQL

## 1. Thứ tự chạy Async trong JS
1. Toàn bộ code đồng bộ trên **Call Stack**
2. Toàn bộ **Microtask Queue** (\`Promise.then\`, \`await\`)
3. **1 Macrotask** (\`setTimeout\`, sự kiện DOM) -> quay lại bước 2.

## 2. HTTP Methods & Semantics
- \`GET\`: Đọc dữ liệu (an toàn, idempotent)
- \`PUT\`: Thay thế toàn bộ tài nguyên (idempotent)
- \`PATCH\`: Cập nhật từng phần tài nguyên
- \`POST\`: Tạo mới hoặc thực thi hành động

## 3. Composite Index SQL
\`CREATE INDEX idx ON table (equality_col, range_col DESC);\``,
      createdAt: today,
    },
    {
      id: 'subj-english',
      name: 'Tiếng Anh TOEIC (0 → 800+)',
      code: 'ENG101',
      credits: 2,
      targetGrade: '800+ TOEIC',
      instructorOrDesc: 'Lộ trình 4 chặng từ Mất gốc (0) → 800+ TOEIC: Ngữ pháp Part 5–6, Chiến thuật Nghe Part 1–4 & Đọc hiểu Part 7',
      domain: 'language',
      colorToken: 'emerald',
      icon: '🌿',
      curriculumTrackId: 'toeic',
      matchKeywords: ['toeic', 'english', 'tiếng anh', 'ngoại ngữ', 'part 5', 'part 6', 'part 7', 'listening', 'reading', 'collocation', 'từ vựng', 'ielts'],
      customLessons: [],
      cheatSheetMarkdown: `# Sổ tay Chiến thuật & Công thức TOEIC (0 → 800+)

## 1. Phân bổ thời gian vàng 120 phút (200 câu)
- **Listening (Part 1–4)**: \`45 phút\` (bám nhịp băng, đọc trước 3 câu hỏi ở P3–P4)
- **Part 5 (30 câu)**: \`10 phút\` (~20 giây/câu — ưu tiên quy tắc Từ loại 5 giây)
- **Part 6 (16 câu)**: \`10 phút\` (~2.5 phút/đoạn — soi câu trước & sau ở câu điền câu)
- **Part 7 (54 câu)**: \`55 phút\` (28p Đoạn đơn · 25p Đoạn kép/ba · 2p rà soát tô kín 200 câu)

## 2. Công thức 5 giây Part 5 & Ngữ pháp 800+
- \`a/an/the/our + (Adv) + (Adj) + N\` · \`make/keep/find/consider + O + Adj\`
- **Liên từ (+ S+V)**: \`although, because, while\` ≠ **Giới từ (+ N/V-ing)**: \`despite, due to, during\`
- **Đảo ngữ 800+**: \`Should + S + V0\` · \`Had + S + V3\` · \`Not only + Trợ ĐT + S + V\`
- **Giả định**: \`suggest / request / recommend / imperative + that + S + (be) V0\`

## 3. Collocations công sở ăn điểm cao
- \`comply with\` = \`adhere to\` = \`abide by\` (tuân thủ) · \`meet standards\` (không giới từ)
- \`reimburse ... for expenses\` (hoàn chi phí) · \`expedite a shipment\` (đẩy nhanh giao hàng)
- \`complimentary\` (miễn phí) ≠ \`complementary\` (bổ sung)`,
      createdAt: today,
    },
    {
      id: 'subj-reading',
      name: 'Đọc sách & Phương pháp học sâu',
      code: 'SELF01',
      credits: 2,
      targetGrade: '1 cuốn / tháng',
      instructorOrDesc: 'Feynman & Active Recall, SM-2, Ghi chép Cornell/Zettelkasten, Deep Work 90p & Thói quen 1%',
      domain: 'reading',
      colorToken: 'rose',
      icon: '☕',
      curriculumTrackId: 'self',
      matchKeywords: ['đọc sách', 'atomic habits', 'feynman', 'cornell', 'zettelkasten', 'thói quen', 'tự học', 'deep work', 'sm-2', 'active recall', 'ddia'],
      customLessons: [],
      cheatSheetMarkdown: `# Khung Đọc Sâu & Ghi Chú Zettelkasten

## Quy trình 4 bước cho mỗi chương sách
1. **Đặt câu hỏi trước khi đọc**: Tác giả muốn giải quyết vấn đề gì?
2. **Đánh dấu ý nguyên tử**: Mỗi ghi chú chỉ xoay quanh 1 ý tưởng cốt lõi.
3. **Diễn giải Feynman**: Tự nói lại trong 3 câu như kể cho một người bạn.
4. **Liên kết \`[[...]]\` & SM-2**: Nối với ghi chú cũ và trích 2–3 thẻ Flashcard.`,
      createdAt: today,
    },
  ];
}

const LEGACY_SEED_CUSTOM_LESSON_IDS = new Set<string>([
  'web-lesson-1',
  'web-lesson-2',
  'eng-lesson-1',
  'read-lesson-1',
]);

function migrateLoadedSubjects(rawSubjects: SubjectItem[]): {
  subjects: SubjectItem[];
  changed: boolean;
} {
  const seeds = createSeedSubjects();
  const seedByCode = new Map(seeds.map((s) => [s.code.toUpperCase(), s]));
  let changed = false;

  const migrated = rawSubjects.map((subj) => {
    const code = (subj.code || '').trim().toUpperCase();
    const seedMatch = seedByCode.get(code);
    let next: SubjectItem = subj;

    // 1. Safe non-destructive migration for ENG101 (IELTS -> TOEIC 0 -> 800+)
    if (code === 'ENG101' || subj.id === 'subj-english') {
      const engSeed = seedByCode.get('ENG101');
      if (engSeed) {
        const isLegacyIeltsName =
          /ielts|học thuật/i.test(subj.name || '') ||
          subj.name.trim() === 'Tiếng Anh';
        const isLegacyIeltsTarget = /ielts/i.test(subj.targetGrade || '');
        const isLegacyIeltsDesc = /ielts|writing task 2|từ vựng c1/i.test(
          subj.instructorOrDesc || ''
        );
        const isLegacyIeltsCheat = /collocations c1|writing task 2/i.test(
          subj.cheatSheetMarkdown || ''
        );
        const filteredCustom = Array.isArray(subj.customLessons)
          ? subj.customLessons.filter((l) => !LEGACY_SEED_CUSTOM_LESSON_IDS.has(l.id))
          : [];
        const mergedKeywords = Array.from(
          new Set([
            ...(Array.isArray(subj.matchKeywords) ? subj.matchKeywords : []),
            ...engSeed.matchKeywords,
          ])
        );

        const needsUpdate =
          subj.curriculumTrackId !== 'toeic' ||
          isLegacyIeltsName ||
          isLegacyIeltsTarget ||
          isLegacyIeltsDesc ||
          isLegacyIeltsCheat ||
          filteredCustom.length !== (subj.customLessons?.length || 0) ||
          mergedKeywords.length !== (subj.matchKeywords?.length || 0);

        if (needsUpdate) {
          changed = true;
          next = {
            ...subj,
            name: isLegacyIeltsName ? engSeed.name : subj.name,
            targetGrade: isLegacyIeltsTarget ? engSeed.targetGrade : subj.targetGrade,
            instructorOrDesc: isLegacyIeltsDesc
              ? engSeed.instructorOrDesc
              : subj.instructorOrDesc,
            cheatSheetMarkdown: isLegacyIeltsCheat
              ? engSeed.cheatSheetMarkdown
              : subj.cheatSheetMarkdown,
            curriculumTrackId: 'toeic',
            matchKeywords: mergedKeywords,
            customLessons: filteredCustom,
          };
        }
      }
      return next;
    }

    // 2. Safe non-destructive migration for WEB202 (attach 'web' track & strip legacy static seed stubs only)
    if (code === 'WEB202' || subj.id === 'subj-web') {
      const filteredCustom = Array.isArray(subj.customLessons)
        ? subj.customLessons.filter((l) => !LEGACY_SEED_CUSTOM_LESSON_IDS.has(l.id))
        : [];
      if (
        subj.curriculumTrackId !== 'web' ||
        filteredCustom.length !== (subj.customLessons?.length || 0)
      ) {
        changed = true;
        next = {
          ...subj,
          curriculumTrackId: 'web',
          customLessons: filteredCustom,
        };
      }
      return next;
    }

    // 3. Safe non-destructive migration for SELF01 (attach 'self' track & strip legacy static seed stub only)
    if (code === 'SELF01' || subj.id === 'subj-reading') {
      const filteredCustom = Array.isArray(subj.customLessons)
        ? subj.customLessons.filter((l) => !LEGACY_SEED_CUSTOM_LESSON_IDS.has(l.id))
        : [];
      const selfSeed = seedMatch;
      const mergedKeywords = selfSeed
        ? Array.from(
            new Set([
              ...(Array.isArray(subj.matchKeywords) ? subj.matchKeywords : []),
              ...selfSeed.matchKeywords,
            ])
          )
        : subj.matchKeywords;

      if (
        subj.curriculumTrackId !== 'self' ||
        filteredCustom.length !== (subj.customLessons?.length || 0) ||
        mergedKeywords.length !== (subj.matchKeywords?.length || 0)
      ) {
        changed = true;
        next = {
          ...subj,
          curriculumTrackId: 'self',
          matchKeywords: mergedKeywords,
          customLessons: filteredCustom,
        };
      }
      return next;
    }

    return next;
  });

  return { subjects: migrated, changed };
}

export function loadSubjects(): SubjectItem[] {
  try {
    const raw = window.localStorage.getItem(SUBJECTS_LS_KEY);
    if (!raw) return createSeedSubjects();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createSeedSubjects();
    }
    const { subjects, changed } = migrateLoadedSubjects(parsed as SubjectItem[]);
    if (changed) {
      saveSubjects(subjects);
    }
    return subjects;
  } catch {
    return createSeedSubjects();
  }
}

export function saveSubjects(subjects: SubjectItem[]): void {
  try {
    window.localStorage.setItem(SUBJECTS_LS_KEY, JSON.stringify(subjects));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCompletedCurriculumIds(): string[] {
  try {
    const raw = window.localStorage.getItem(CURRICULUM_DONE_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveCompletedCurriculumIds(ids: string[]): void {
  try {
    window.localStorage.setItem(CURRICULUM_DONE_LS_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore
  }
}

export function loadCompletedCurriculumDates(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CURRICULUM_DONE_DATES_LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function recordCurriculumLessonDate(lessonId: string, completed: boolean, dateStr?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadCompletedCurriculumDates();
    if (completed) {
      current[lessonId] = dateStr || new Date().toISOString().slice(0, 10);
    } else {
      delete current[lessonId];
    }
    window.localStorage.setItem(CURRICULUM_DONE_DATES_LS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function clearLessonProgressStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LESSON_PROGRESS_LS_KEY, JSON.stringify({}));
    window.localStorage.setItem(CURRICULUM_DONE_DATES_LS_KEY, JSON.stringify({}));
  } catch {
    // ignore
  }
}

export function resetAllSubjectsProgress(subjects?: SubjectItem[]): SubjectItem[] {
  const source = subjects && subjects.length > 0 ? subjects : loadSubjects();
  const resetSubjects = source.map((subj) => ({
    ...subj,
    customLessons: Array.isArray(subj.customLessons)
      ? subj.customLessons.map((lesson) => ({ ...lesson, completed: false }))
      : [],
  }));
  saveSubjects(resetSubjects);
  saveCompletedCurriculumIds([]);
  clearLessonProgressStorage();
  return resetSubjects;
}

export function getSubjectLessonProgress(
  subject: SubjectItem,
  completedCurriculumIds: string[]
): { done: number; total: number; percent: number } {
  const curriculumLessons = subject.curriculumTrackId
    ? CATALOG_LESSON_SUMMARIES.filter((l) => l.trackId === subject.curriculumTrackId)
    : [];
  const curriculumDone = curriculumLessons.filter((l) =>
    completedCurriculumIds.includes(l.id)
  ).length;
  const customTotal = subject.customLessons.length;
  const customDone = subject.customLessons.filter((l) => l.completed).length;

  const total = curriculumLessons.length + customTotal;
  const done = curriculumDone + customDone;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, percent };
}

function scoreSubjectMatch(
  textBlob: string,
  domain: DomainId | undefined,
  subject: SubjectItem
): number {
  let score = 0;
  const lower = textBlob.toLowerCase();
  for (const kw of subject.matchKeywords) {
    const cleanKw = kw.trim().toLowerCase();
    if (!cleanKw) continue;
    if (lower.includes(cleanKw)) {
      score += 10;
    }
  }
  if (lower.includes(subject.code.toLowerCase()) || lower.includes(subject.name.toLowerCase())) {
    score += 15;
  }
  if (domain && domain === subject.domain) {
    score += 3;
  }
  return score;
}

export function resolvePrimarySubjectId(
  explicitSubjectId: string | undefined,
  textBlob: string,
  domain: DomainId | undefined,
  subjects: SubjectItem[]
): string | null {
  if (explicitSubjectId && subjects.some((s) => s.id === explicitSubjectId)) {
    return explicitSubjectId;
  }
  let bestId: string | null = null;
  let bestScore = 0;
  for (const subj of subjects) {
    const sc = scoreSubjectMatch(textBlob, domain, subj);
    if (sc > bestScore) {
      bestScore = sc;
      bestId = subj.id;
    }
  }
  return bestScore >= 3 ? bestId : null;
}

export function filterNotesForSubject(notes: Note[], subject: SubjectItem, allSubjects: SubjectItem[]): Note[] {
  return notes.filter((n) => {
    const blob = `${n.title} ${n.tags.join(' ')} ${n.content.slice(0, 400)}`;
    return resolvePrimarySubjectId(n.subjectId, blob, n.domain, allSubjects) === subject.id;
  });
}

export function filterLibraryForSubject(
  resources: LibraryResource[],
  subject: SubjectItem,
  allSubjects: SubjectItem[]
): LibraryResource[] {
  return resources.filter((r) => {
    const blob = `${r.title} ${r.authorOrSource} ${r.textContent?.slice(0, 300) || ''}`;
    return resolvePrimarySubjectId(r.subjectId, blob, r.domain, allSubjects) === subject.id;
  });
}

export function filterDecksForSubject(
  decks: FlashcardDeck[],
  subject: SubjectItem,
  allSubjects: SubjectItem[]
): FlashcardDeck[] {
  return decks.filter((d) => {
    const blob = `${d.title} ${d.description}`;
    return resolvePrimarySubjectId(d.subjectId, blob, d.domain, allSubjects) === subject.id;
  });
}

export function filterQuizzesForSubject(
  quizzes: Quiz[],
  subject: SubjectItem,
  allSubjects: SubjectItem[]
): Quiz[] {
  return quizzes.filter((q) => {
    const blob = `${q.title} ${q.questions.slice(0, 3).map((x) => x.question).join(' ')}`;
    return resolvePrimarySubjectId(q.subjectId, blob, q.domain, allSubjects) === subject.id;
  });
}

export function filterMistakesForSubject(
  mistakes: MistakeItem[],
  subject: SubjectItem,
  allSubjects: SubjectItem[]
): MistakeItem[] {
  return mistakes.filter((m) => {
    const blob = `${m.sourceTitle} ${m.prompt} ${m.correctAnswer}`;
    return resolvePrimarySubjectId(undefined, blob, m.domain, allSubjects) === subject.id;
  });
}

export function filterTasksForSubject(
  tasks: StudyTask[],
  subject: SubjectItem,
  allSubjects: SubjectItem[]
): StudyTask[] {
  return tasks.filter((t) => {
    const blob = t.title;
    return resolvePrimarySubjectId(t.subjectId, blob, t.domain, allSubjects) === subject.id;
  });
}

export function filterExamsForSubject(
  exams: ExamCountdown[],
  subject: SubjectItem,
  allSubjects: SubjectItem[]
): ExamCountdown[] {
  return exams.filter((ex) => {
    const blob = ex.title;
    return resolvePrimarySubjectId(ex.subjectId, blob, ex.domain, allSubjects) === subject.id;
  });
}
