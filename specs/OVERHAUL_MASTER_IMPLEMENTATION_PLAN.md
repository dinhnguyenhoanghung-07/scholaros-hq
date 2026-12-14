# MASTER IMPLEMENTATION PLAN — ĐẠI CẢI TỔ SCHOLAROS V4 (40 WAVES / 6 RELEASES)
- **Nguồn tổng hợp:** 100% Consensus (`specs/OVERHAUL_STEP1_CONSENSUS.md`) + Kỹ thuật tối ưu từ Codex (`responses/overhaul_codex_design.md`)
- **Single Source of Truth:** GitHub `dinhnguyenhoanghung-07/scholaros-hq` (nhánh `dev`, xuất phát `9bea249`). Google AI Studio (`https://scholaros-hung2007.ai.studio/`) chỉ nhận từng đợt frontend đã vượt kiểm định (`R1..R6`), không để phân kỳ nhánh.

## 1. Quy chuẩn Kiến trúc Cuối cùng (Đã giải quyết hết các bẫy triển khai)
1. **Storage & Boot (`R1`):**
   - `ScholarOSCore` IndexedDB (10 stores: `profile, learning, review, planner, library, activity, media [SHA-256], meta, journal, quarantine`) + `Memory Snapshot` đồng bộ giữ tương thích `loadX()` hiện tại + `DomainStore` (`useSyncExternalStore`) + `Drivers` (`IndexedDbDriver`, `LegacyStorageDriver`, `MemoryDriver` cho `node:test`).
   - Entry `main.tsx` bootstrap async qua `StorageBoot` trước khi dynamic-import `App.tsx`, khóa ghi tuyệt đối trước `bootState === 'ready'`. Atomic Restore `G17 -> G18` + `navigator.locks` + `BroadcastChannel` + fencing `expectedGeneration`/`expectedRevision`.
   - 2 chế độ Backup: Quick JSON (cảnh báo media bị trừ, 0 `media-ref://` mồ côi) & Full ZIP (SHA-256 media).
2. **Question Integrity & Học thật (`R2`):**
   - Dùng `AssessmentQuestion` nội bộ + `legacyAdapter` giữ tương thích tuple 4 cũ; lưu `attemptSeed` + `optionOrderByQuestion` trong IndexedDB; dọn sạch **238/240 câu Toàn diện**, **52 câu C++ MCQ (46/52 B + 38/52 lộ chữ cái)**, **21 câu Part 2 B1 (`19A/2B/0C`)**, **2 câu Diagnostic Part 2**, **12 câu Checkpoint trùng** và **100+ giải thích TOEIC lộ A/B/C/D**.
   - CI `npm run audit:questions`: chặn phân bố lệch, chặn lợi thế độ dài dài nhất (> +15pp), chặn trùng đề đánh giá, kiểm tra giải thích sau shuffle.
   - Tách 5 bằng chứng học (`Đọc | Tự thử 60% | Quiz đạt >= 80% | AC thật từ Judge | Vận dụng D+7`), 3 đồng hồ (`planned / timerElapsed / activeStudy`), Event-Derived Streak, Radar TOEIC chia theo tổng câu từng Part.
3. **Luồng học & Dịch vụ (`R3` + `R5`):**
   - `PlainText / InlineRichText / BlockRichText` (hết backtick/LaTeX thô + test render 0 `.katex-error`); Flashcards `language | code | concept` + `linkedCardId` với Mistake Bank; Quiz & Pomodoro bền vững trong IndexedDB; Hash Routing `#/...`.
   - AI `/api/ai/*` adapter trên Worker + CORS cho `scholaros-hung2007.ai.studio`; C++ Judge capability JSON check thật + verify `suites.generated.json` theo `problemId`/`suiteHash`; TOEIC **74 nhóm audio manifest** + **12–15 tranh SVG Part 1** + chế độ Exam chuẩn IIBC ẩn script câu hỏi/đáp án.
4. **UX 6 mục, Mobile 1 tay & Hiệu năng `<= 850 KB / 250 KB gzip` (`R4` + `R6`):**
   - Sidebar 6 mục (`Hôm nay | Học | Luyện tập | Ôn tập | Kế hoạch | Thư viện`), Mobile Bottom Nav 5 nút (`>= 44px`), Hero `Y=80–260px` (`<= 12` nút), Micro-Stepper `① Đọc ② Ví dụ ③ Luyện ④ Ôn`, Focus Dock tự thu gọn + padding đáy động.
   - `events.ts`, `pomodoroCore.ts`, `catalogIndex.ts` build-time (~20 KB), conditional mount `GlobalTutorDrawer`, trì hoãn `BlockRichText + KaTeX`, `IntersectionObserver` cho Tree, tách Strangler `App.tsx`, `SubjectsView.tsx`, `QuizView.tsx` + chuyển `localStorage` 4 đợt (`audit-storage.ts` AST).

## 2. Thứ tự Triển khai & Điểm bàn giao Release (`R1` → `R6`)
- **R1 (W01–W14):** Data Integrity & Backup/Restore → Kiểm thử Playwright E01–E14.
- **R2 (W15–W22):** Probe sớm + Biên tập & Kiểm định 240 Toàn diện / 52 C++ / TOEIC + Mastery 60/80 + Clock/Streak/Radar → `audit:questions` + E15–E24.
- **R3 (W23–W27):** RichText + SM-2 Domain + Quiz/Pomodoro bền vững + Hash Routing + AI/Judge tối thiểu → E18–E27.
- **R4 (W28–W30):** UX 6 mục + Today Hero + Mobile 1 tay → Playwright 360/390/430/1280 + E28.
- **R5 (W31–W36):** Worker CORS/Routes + Verified Judge + TOEIC Audio CDN/Offline Cache + 12–15 SVG Part 1 + Exam Simulation → E22–E26.
- **R6 (W37–W40):** Bundle Budget `<= 850 KB raw / <= 250 KB gzip` (mục tiêu nội bộ `750/220`) + Strangler tách 3 file lớn + `audit-storage.ts` + Full 30-scenario Playwright E01–E30 → **Đồng bộ & Publish lên Google AI Studio (`https://scholaros-hung2007.ai.studio/`) + Codex Re-Audit mục tiêu >= 8,5–9/10!**
