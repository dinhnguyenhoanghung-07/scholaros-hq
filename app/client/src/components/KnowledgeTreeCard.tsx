import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Loader2, RefreshCw, RotateCcw, Sparkles, Wind, X } from 'lucide-react';
import { generateCinematicImage } from '../services/aiClient';
import {
  CompanionState,
  KNOWLEDGE_TREE_STAGES,
  getKnowledgeTreeStage,
  isRestShieldActiveToday,
  loadCompanionState,
  subscribeCompanionState,
} from '../utils/companionStorage';
import {
  ATMOSPHERE_META,
  AtmospherePreset,
  LivingTreeController,
  ResolvedAtmosphere,
  TreeStageIndex,
  resolveAtmosphere,
} from '../utils/livingTreeRenderer';
import {
  SavedTreeArtRecord,
  buildKnowledgeTree8KPrompt,
  listAllTreeArt,
  saveTreeArt,
} from '../utils/treeArtStorage';

export interface KnowledgeTreeCardProps {
  todayStudyMinutes?: number;
  totalStudyMinutes?: number;
  completedLessonsCount?: number;
  totalCurriculumLessonsCount?: number;
  streakDays?: number;
  restShieldActiveToday?: boolean;
  companionState?: CompanionState;
  companionName?: string;
  userName?: string;
  compact?: boolean;
  sessionActive?: boolean;
  onStartGuidedSession?: () => void;
  className?: string;
}

const ATMOSPHERE_OPTIONS: ReadonlyArray<{
  preset: AtmospherePreset;
  label: string;
  title: string;
}> = [
  { preset: 'auto', label: 'Tự động', title: 'Ánh sáng tự động theo giờ thực' },
  { preset: 'dawn', label: '🌄', title: 'Bình minh sương sớm' },
  { preset: 'day', label: '☀️', title: 'Ban ngày nắng xuyên lá' },
  { preset: 'sunset', label: '🌅', title: 'Hoàng hôn giờ vàng điện ảnh' },
  { preset: 'night', label: '🌙', title: 'Đêm sao đom đóm' },
];

function personalizeNote(note: string, userName: string, companionName: string): string {
  const userLower = userName.trim().toLowerCase() || 'anh';
  const companionCap = companionName.trim() || 'Em';
  return note.replace(/\banh\b/g, userLower).replace(/\bEm\b/g, companionCap);
}

interface LivingTreeCanvasProps {
  stage: TreeStageIndex;
  stageLabel: string;
  atmosphere: ResolvedAtmosphere;
  compact?: boolean;
  sessionActive?: boolean;
  overlayOnly?: boolean;
  className?: string;
  controllerRef: React.MutableRefObject<LivingTreeController | null>;
  onCanvasClick?: (e: React.MouseEvent<HTMLCanvasElement>) => void;
}

const LivingTreeCanvas: React.FC<LivingTreeCanvasProps> = ({
  stage,
  stageLabel,
  atmosphere,
  compact = false,
  sessionActive = false,
  overlayOnly = false,
  className = '',
  controllerRef,
  onCanvasClick,
}) => {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasElRef.current;
    if (!canvas) return;
    const ctrl = new LivingTreeController(canvas, {
      stage,
      atmosphere,
      compact,
      sessionActive,
      overlayOnly,
    });
    controllerRef.current = ctrl;
    return () => {
      ctrl.destroy();
      if (controllerRef.current === ctrl) {
        controllerRef.current = null;
      }
    };
    // Initialize once per canvas mount; live updates flow through updateOptions below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.updateOptions({
      stage,
      atmosphere,
      compact,
      sessionActive,
      overlayOnly,
    });
  }, [stage, atmosphere, compact, sessionActive, overlayOnly, controllerRef]);

  return (
    <canvas
      ref={canvasElRef}
      onClick={onCanvasClick}
      role="img"
      aria-label={`Minh họa Cây Tri Thức giai đoạn ${stage + 1}: ${stageLabel}`}
      title="Chạm vào bất kỳ điểm nào để gọi cơn gió thoảng qua tán cây"
      className={`w-full h-full block cursor-pointer select-none ${className}`}
    />
  );
};

export const KnowledgeTreeCard: React.FC<KnowledgeTreeCardProps> = ({
  todayStudyMinutes = 0,
  totalStudyMinutes = 0,
  completedLessonsCount = 0,
  totalCurriculumLessonsCount = 12,
  streakDays = 0,
  restShieldActiveToday: restShieldProp,
  companionState: externalState,
  companionName = 'Em',
  userName = 'Anh',
  compact = false,
  sessionActive = false,
  onStartGuidedSession,
  className = '',
}) => {
  const [internalState, setInternalState] = useState<CompanionState>(() => loadCompanionState());
  const [atmospherePreset, setAtmospherePreset] = useState<AtmospherePreset>('auto');
  const [clockTick, setClockTick] = useState<number>(() => Date.now());
  const [previewStage, setPreviewStage] = useState<TreeStageIndex | null>(null);
  const [breezeActive, setBreezeActive] = useState(false);

  // Opt-in 4K/8K AI Photo mode via Google Nano Banana 3 (persisted locally in IndexedDB; zero auto API calls on load)
  const [savedArtByStage, setSavedArtByStage] = useState<Record<number, SavedTreeArtRecord>>({});
  const [viewMode, setViewMode] = useState<'canvas' | 'photo8k'>('canvas');
  const [artResolution, setArtResolution] = useState<'4K' | '8K'>('8K');
  const [generatingStageNum, setGeneratingStageNum] = useState<number | null>(null);
  const [artError, setArtError] = useState<string | null>(null);

  const controllerRef = useRef<LivingTreeController | null>(null);
  const breezeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (breezeTimerRef.current !== null) {
        window.clearTimeout(breezeTimerRef.current);
      }
    };
  }, []);

  // Read any previously saved 8K tree photos from local IndexedDB (never calls API)
  useEffect(() => {
    if (compact) return;
    let cancelled = false;
    void listAllTreeArt().then((records) => {
      if (!cancelled) {
        setSavedArtByStage(records);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [compact]);

  useEffect(() => {
    if (externalState) return;
    setInternalState(loadCompanionState());
    return subscribeCompanionState((next) => setInternalState(next));
  }, [externalState]);

  // Keep auto atmosphere synced to real local time
  useEffect(() => {
    if (atmospherePreset !== 'auto') return;
    const timer = window.setInterval(() => setClockTick(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [atmospherePreset]);

  const resolvedAtmosphere = useMemo<ResolvedAtmosphere>(
    () => resolveAtmosphere(atmospherePreset, new Date(clockTick)),
    [atmospherePreset, clockTick]
  );

  const atmosphereMeta = ATMOSPHERE_META[resolvedAtmosphere];

  const handleTriggerGust = useCallback((normX?: number, normY?: number) => {
    controllerRef.current?.triggerGust(normX, normY);
    setBreezeActive(true);
    if (breezeTimerRef.current !== null) {
      window.clearTimeout(breezeTimerRef.current);
    }
    breezeTimerRef.current = window.setTimeout(() => {
      setBreezeActive(false);
      breezeTimerRef.current = null;
    }, 850);
  }, []);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.25;
      const ny = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.45;
      handleTriggerGust(nx, ny);
    },
    [handleTriggerGust]
  );

  const activeState = externalState ?? internalState;
  const isRestingToday =
    typeof restShieldProp === 'boolean'
      ? restShieldProp
      : isRestShieldActiveToday(activeState);

  const safeTodayMinutes =
    Number.isFinite(todayStudyMinutes) && todayStudyMinutes > 0
      ? Math.floor(todayStudyMinutes)
      : 0;
  const safeTotalMinutes =
    Number.isFinite(totalStudyMinutes) && totalStudyMinutes > 0
      ? Math.floor(totalStudyMinutes)
      : 0;
  const safeLessons =
    Number.isFinite(completedLessonsCount) && completedLessonsCount > 0
      ? Math.floor(completedLessonsCount)
      : 0;
  const safeStreak =
    Number.isFinite(streakDays) && streakDays > 0 ? Math.floor(streakDays) : 0;

  const realStageInfo = useMemo(
    () =>
      getKnowledgeTreeStage(safeTotalMinutes, safeLessons, activeState, new Date(clockTick), {
        streakDays: safeStreak,
        totalCurriculumLessons: totalCurriculumLessonsCount,
      }),
    [safeTotalMinutes, safeLessons, activeState, clockTick, safeStreak, totalCurriculumLessonsCount]
  );

  const isPreviewingOther = previewStage !== null && previewStage !== realStageInfo.stage;
  const displayedStage = previewStage ?? realStageInfo.stage;
  const displayedDef = KNOWLEDGE_TREE_STAGES[displayedStage];
  const currentStageNumber = displayedDef.stageNumber as 1 | 2 | 3 | 4 | 5 | 6;
  const savedArtForStage = savedArtByStage[currentStageNumber] ?? null;
  const isShowing8KPhoto = viewMode === 'photo8k' && Boolean(savedArtForStage);
  const isGeneratingCurrent = generatingStageNum === currentStageNumber;
  const isGeneratingAny = generatingStageNum !== null;

  const handleGenerate8KArt = useCallback(
    async (stageNum: 1 | 2 | 3 | 4 | 5 | 6, overrideResolution?: '4K' | '8K') => {
      if (generatingStageNum !== null) return;
      const targetResolution = overrideResolution || artResolution;
      setArtError(null);
      setGeneratingStageNum(stageNum);
      try {
        const prompt = buildKnowledgeTree8KPrompt(stageNum);
        const result = await generateCinematicImage({
          prompt,
          aspectRatio: '16:9',
          resolution: targetResolution,
        });
        const saved = await saveTreeArt(
          stageNum,
          result.imageUrl,
          prompt,
          result.modelUsed || result.model || 'gemini-nano-banana-3',
          result.resolution || targetResolution
        );
        setSavedArtByStage((prev) => ({
          ...prev,
          [stageNum]: saved,
        }));
        setViewMode('photo8k');
      } catch (err) {
        const msg =
          err instanceof Error && err.message.trim()
            ? err.message
            : 'Chưa thể tạo ảnh Nano Banana 3 lúc này. Bạn thử bấm lại sau ít giây nhé.';
        setArtError(msg);
      } finally {
        setGeneratingStageNum(null);
      }
    },
    [generatingStageNum, artResolution]
  );

  const userLower = userName.trim().toLowerCase() || 'anh';
  const warmNote = useMemo(
    () => personalizeNote(displayedDef.companionNote, userName, companionName),
    [displayedDef.companionNote, userName, companionName]
  );

  // Compact variant for FocusModeView & GuidedSessionModal
  if (compact) {
    return (
      <section
        aria-label="Cây Tri Thức đồng hành"
        className={`rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 ${className}`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`w-28 h-20 shrink-0 rounded-lg border border-[#EAE4D9] dark:border-[#2B2824] overflow-hidden ${atmosphereMeta.bgFallbackClass}`}
          >
            <LivingTreeCanvas
              stage={realStageInfo.stage}
              stageLabel={realStageInfo.label}
              atmosphere={resolvedAtmosphere}
              compact
              sessionActive={sessionActive}
              controllerRef={controllerRef}
              onCanvasClick={handleCanvasClick}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-600 dark:text-stone-300">
              <span>Cây Tri Thức</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Mốc {realStageInfo.stageNumber}/6</span>
              <span aria-hidden="true">·</span>
              <span>{atmosphereMeta.shortLabel}</span>
            </div>

            <h3 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
              {realStageInfo.label}
            </h3>

            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-2">
              {sessionActive
                ? `${companionName} đang cùng ${userLower} giữ nhịp thật êm — từng phút tập trung thật đang nuôi cây lớn lên.`
                : warmNote}
            </p>

            <div className="pt-1 space-y-1">
              <div
                className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden"
                role="progressbar"
                aria-valuenow={realStageInfo.progressToNext}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tiến độ trưởng thành của Cây Tri Thức"
              >
                <div
                  className="h-full rounded-full bg-[#3F7A56] dark:bg-[#78AD87] transition-all duration-500 ease-out"
                  style={{
                    width: `${realStageInfo.progressToNext > 0 ? Math.max(4, realStageInfo.progressToNext) : 0}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300">
                <span className="truncate">
                  {realStageInfo.nextStageLabel
                    ? `Kế tiếp: ${realStageInfo.nextStageLabel}`
                    : 'Cây Sồi Cổ Thụ Nghìn Năm'}
                </span>
                <span className="font-sans tabular-nums shrink-0">
                  {realStageInfo.progressToNext}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Cây Tri Thức sống động"
      className={`rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-3.5 min-w-0 ${className}`}
    >
      {/* 1. Living Botanical Canvas / 8K AI Photo + 60fps Overlay Viewport (330px–370px) */}
      <div className="space-y-2">
        <div
          className={`relative rounded-lg border border-[#E6DFD3] dark:border-[#2D2A26] overflow-hidden h-[330px] sm:h-[370px] w-full ${atmosphereMeta.bgFallbackClass}`}
        >
          {isShowing8KPhoto && savedArtForStage ? (
            <>
              <img
                src={savedArtForStage.imageUrl}
                alt={`Ảnh 8K Cây Tri Thức giai đoạn ${displayedDef.stageNumber}: ${displayedDef.label}`}
                className="absolute inset-0 w-full h-full object-cover kt-photo-breathe select-none pointer-events-none"
              />
              {/* Subtle edge vignette to preserve legibility of corner controls without darkening the oak */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/22 via-transparent to-black/32"
              />
              {/* Transparent 60fps Canvas overlay: god-rays, mist wisps, 3D falling oak leaves & gust interaction */}
              <LivingTreeCanvas
                key="overlay-60fps"
                overlayOnly
                stage={displayedStage}
                stageLabel={displayedDef.label}
                atmosphere={resolvedAtmosphere}
                sessionActive={sessionActive}
                controllerRef={controllerRef}
                onCanvasClick={handleCanvasClick}
                className="absolute inset-0"
              />
            </>
          ) : (
            <LivingTreeCanvas
              key="full-60fps"
              stage={displayedStage}
              stageLabel={displayedDef.label}
              atmosphere={resolvedAtmosphere}
              sessionActive={sessionActive}
              controllerRef={controllerRef}
              onCanvasClick={handleCanvasClick}
            />
          )}

          {/* Top Bar Overlay: 8K AI Photo Trigger + Compact Atmosphere Switcher (flex-wrap prevents 390px overlap) */}
          <div className="pointer-events-none absolute top-2 inset-x-2 sm:top-2.5 sm:inset-x-2.5 z-10 flex flex-wrap items-center justify-between gap-1.5">
            {/* Top-Left Subtle Nano Banana 3 (4K/8K) AI Photo Trigger / 1-Tap Switcher (strictly opt-in) */}
            <div className="pointer-events-auto inline-flex items-center gap-1 min-w-0">
              {!savedArtForStage ? (
                <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#14171A]/62 backdrop-blur-[4px] border border-white/14">
                  <button
                    type="button"
                    disabled={isGeneratingAny}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleGenerate8KArt(currentStageNumber, artResolution);
                    }}
                    title={`Tạo ảnh ${artResolution} điện ảnh bằng Google Nano Banana 3 cho mốc hiện tại, lưu offline trong trình duyệt và phủ hiệu ứng gió 60fps`}
                    className="min-h-[26px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-md hover:bg-white/15 disabled:opacity-70 text-[#FAF9F6] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white"
                  >
                    {isGeneratingCurrent ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>Đang vẽ {artResolution}...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="sm:hidden">Ảnh {artResolution}</span>
                        <span className="hidden sm:inline">Ảnh {artResolution} (AI)</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isGeneratingAny}
                    onClick={(e) => {
                      e.stopPropagation();
                      setArtResolution((prev) => (prev === '8K' ? '4K' : '8K'));
                    }}
                    title="Chuyển độ phân giải Nano Banana 3 giữa 4K Siêu nét và 8K Điện ảnh"
                    className="min-h-[24px] px-1.5 py-0.5 rounded bg-white/12 hover:bg-white/22 text-[10px] font-sans font-semibold tabular-nums text-amber-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {artResolution}
                  </button>
                </div>
              ) : (
                <div
                  role="group"
                  aria-label="Chuyển chế độ hiển thị Cây Tri Thức"
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#14171A]/62 backdrop-blur-[4px] border border-white/14"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewMode('canvas');
                    }}
                    aria-pressed={!isShowing8KPhoto}
                    title="Hiển thị Canvas 60fps chạy offline hoàn toàn"
                    className={`min-h-[26px] px-1.5 sm:px-2 py-0.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !isShowing8KPhoto
                        ? 'bg-white/92 text-[#1C1917] shadow-xs'
                        : 'text-[#FAF9F6]/88 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <span className="sm:hidden">🎨 60fps</span>
                    <span className="hidden sm:inline">🎨 Canvas 60fps</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewMode('photo8k');
                    }}
                    aria-pressed={isShowing8KPhoto}
                    title="Hiển thị Ảnh điện ảnh Nano Banana 3 kèm lớp gió và lá rơi 60fps"
                    className={`min-h-[26px] px-1.5 sm:px-2 py-0.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isShowing8KPhoto
                        ? 'bg-white/92 text-[#1C1917] shadow-xs'
                        : 'text-[#FAF9F6]/88 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    📷 Ảnh {savedArtForStage.resolution || '8K'}
                  </button>
                  {isShowing8KPhoto && (
                    <>
                      <button
                        type="button"
                        disabled={isGeneratingAny}
                        onClick={(e) => {
                          e.stopPropagation();
                          setArtResolution((prev) => (prev === '8K' ? '4K' : '8K'));
                        }}
                        title="Đổi độ phân giải khi vẽ lại (4K / 8K — Nano Banana 3)"
                        className="px-1.5 h-6 rounded-md bg-white/12 hover:bg-white/22 text-[10px] font-sans font-semibold tabular-nums text-amber-200 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {artResolution}
                      </button>
                      <button
                        type="button"
                        disabled={isGeneratingAny}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleGenerate8KArt(currentStageNumber, artResolution);
                        }}
                        title={`Vẽ lại ảnh ${artResolution} điện ảnh bằng Nano Banana 3 cho mốc này`}
                        aria-label={`Vẽ lại ảnh ${artResolution} điện ảnh mới cho mốc này`}
                        className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[#FAF9F6]/88 hover:bg-white/15 hover:text-white disabled:opacity-60 transition-colors shrink-0 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isGeneratingCurrent ? 'animate-spin' : ''}`}
                        />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Top-Right Compact Atmosphere Switcher: Auto/Tự động · 🌄 · ☀️ · 🌅 · 🌙 */}
            <div
              role="group"
              aria-label="Chọn không khí ánh sáng cho Cây Tri Thức"
              className="pointer-events-auto ml-auto inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#14171A]/58 backdrop-blur-[4px] border border-white/12 shrink-0"
            >
              {ATMOSPHERE_OPTIONS.map((opt) => {
                const isActive = atmospherePreset === opt.preset;
                const isText = opt.preset === 'auto';
                return (
                  <button
                    key={opt.preset}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAtmospherePreset(opt.preset);
                    }}
                    aria-pressed={isActive}
                    title={opt.title}
                    className={`min-h-[26px] sm:min-h-[28px] rounded-md text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white ${
                      isText ? 'px-1.5 sm:px-2 py-0.5' : 'w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center'
                    } ${
                      isActive
                        ? 'bg-white/92 text-[#1C1917] dark:bg-slate-800/95 dark:text-amber-200 dark:border dark:border-amber-400/40 shadow-xs'
                        : 'text-[#FAF9F6]/88 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {isText ? (
                      <>
                        <span className="min-[420px]:hidden">Auto</span>
                        <span className="hidden min-[420px]:inline">{opt.label}</span>
                      </>
                    ) : (
                      opt.label
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom-Left Unobtrusive Stage & Lighting Readout (keeps crown completely clear) */}
          <div
            className={`pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-md px-2.5 py-1 text-xs font-medium backdrop-blur-[3px] flex items-center gap-1.5 ${atmosphereMeta.overlayScrimClass}`}
          >
            <span className="tabular-nums">Mốc {displayedDef.stageNumber}/6</span>
            <span aria-hidden="true">·</span>
            <span>
              {isShowing8KPhoto
                ? `Ảnh ${savedArtForStage?.resolution || '8K'} · Nano Banana 3`
                : atmosphereMeta.shortLabel}
            </span>
          </div>

          {/* Bottom-Right Interactive Breeze Trigger */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTriggerGust(0.2, 0.45);
            }}
            className={`absolute bottom-2.5 right-2.5 z-10 min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[#FAF9F6] text-xs font-medium backdrop-blur-[4px] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              breezeActive
                ? 'bg-[#2C4A3A]/82 scale-[0.98]'
                : 'bg-[#14171A]/68 hover:bg-[#14171A]/85'
            }`}
          >
            <Wind
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ${
                breezeActive ? 'translate-x-0.5' : ''
              }`}
            />
            <span>🍃 Gọi cơn gió</span>
          </button>
        </div>

        {/* Dismissible Error Notice if 8K AI Image Generation Fails */}
        {artError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/35 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
          >
            <span className="leading-snug">{artError}</span>
            <button
              type="button"
              onClick={() => setArtError(null)}
              aria-label="Đóng thông báo lỗi"
              className="p-0.5 rounded hover:bg-rose-200/60 dark:hover:bg-rose-900/60 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 6-Stage Preview Journey Selector (1 · 2 · 3 · 4 · 5 · 6) + Về cây thật */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Xem trước 6 giai đoạn lớn lên của Cây Tri Thức"
            className="grid grid-cols-6 gap-1 p-1 rounded-lg bg-[#F5F2EC] dark:bg-[#24221F] border border-[#EAE4D9] dark:border-[#2F2C28] flex-1 min-w-[220px]"
          >
            {KNOWLEDGE_TREE_STAGES.map((item) => {
              const isSelected = displayedStage === item.stage;
              const isRealStage = realStageInfo.stage === item.stage;
              const isUnlocked = item.stage <= realStageInfo.stage;
              const hasSaved8K = Boolean(savedArtByStage[item.stageNumber]);
              return (
                <button
                  key={item.stage}
                  type="button"
                  onClick={() => {
                    setPreviewStage(item.stage === realStageInfo.stage ? null : item.stage);
                    // Showcase cinematic golden-hour rays immediately when inspecting Stage 6 in auto mode
                    if (item.stage === 5 && atmospherePreset === 'auto') {
                      setAtmospherePreset('sunset');
                    }
                  }}
                  aria-pressed={isSelected}
                  title={`Mốc ${item.stageNumber}: ${item.label} (${item.requirementSummary})${hasSaved8K ? ' · Đã lưu Ảnh 8K' : ''}`}
                  className={`relative min-h-[34px] px-1.5 py-1 rounded-md text-xs font-medium tabular-nums transition-colors flex flex-col items-center justify-center cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#FFFFFF] dark:bg-[#171614] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                      : isUnlocked
                        ? 'text-[#2D5A3F] dark:text-[#8DC29B] hover:bg-[#FFFFFF]/65 dark:hover:bg-[#1C1B19]/65'
                        : 'text-stone-600 dark:text-stone-400 hover:bg-[#FFFFFF]/55 dark:hover:bg-[#1C1B19]/55'
                  }`}
                >
                  <span>{item.stageNumber}</span>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-0.5 w-3.5 rounded-full transition-opacity ${
                      isRealStage
                        ? 'bg-[#3F7A56] dark:bg-[#7BB48A] opacity-100'
                        : hasSaved8K
                          ? 'bg-amber-500/80 dark:bg-amber-400/80 opacity-85'
                          : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {isPreviewingOther && (
            <button
              type="button"
              onClick={() => setPreviewStage(null)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#36332E] bg-[#FAF8F4] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F2EFE8] dark:hover:bg-[#2C2925] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Về cây thật</span>
            </button>
          )}
        </div>

        {/* Concise Preview Notice when viewing another stage */}
        {isPreviewingOther && (
          <p className="rounded-lg bg-[#FAF6EC] dark:bg-[#26221B] border border-[#E9DEC8] dark:border-[#3B3428] px-3 py-1.5 text-xs text-[#594726] dark:text-[#E5D3AF] leading-snug tabular-nums">
            Đang xem thử <strong>mốc {displayedDef.stageNumber}</strong> ({displayedDef.label}) · Cây thật của {userLower} ở <strong>mốc {realStageInfo.stageNumber}</strong> ({realStageInfo.label})
          </p>
        )}
      </div>

      {/* 2. Stage Heading, 100% Real Study Achievements & Growth Actions Line */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
            {displayedDef.label}
          </h3>
          <span className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
            {displayedDef.requirementSummary}
          </span>
        </div>

        <p className="text-[13px] text-stone-600 dark:text-stone-300 leading-relaxed">
          {displayedDef.shortDesc}
        </p>

        {/* 100% Real Study Metrics (Zero-Pill Clean Typography) */}
        <p className="pt-0.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
          <span>{safeTotalMinutes.toLocaleString('vi-VN')} phút tập trung</span>
          <span aria-hidden="true" className="mx-1.5 text-stone-400">·</span>
          <span>{safeLessons} bài hoàn thành</span>
          <span aria-hidden="true" className="mx-1.5 text-stone-400">·</span>
          <span>{safeStreak} ngày liên tiếp</span>
        </p>

        {/* Clear, motivating 1-line summary of actions that grow the tree */}
        <p className="text-[11.5px] text-stone-500 dark:text-stone-400 leading-snug">
          Cây lớn lên nhờ: <span className="text-stone-700 dark:text-stone-300">học Focus</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span className="text-stone-700 dark:text-stone-300">hoàn thành bài học</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span className="text-stone-700 dark:text-stone-300">giữ nhịp mỗi ngày</span>
        </p>
      </div>

      {/* 3. Real Evolution Progress Toward Next Milestone */}
      <div className="space-y-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#282623]">
        <div className="flex items-baseline justify-between gap-3 text-xs">
          <span className="text-stone-700 dark:text-stone-200 leading-snug">
            {realStageInfo.nextRequirementText ??
              'Cây đã đạt độ viên mãn Cây Sồi Cổ Thụ Nghìn Năm.'}
          </span>
          <span className="font-sans font-medium tabular-nums text-[#3F7A56] dark:text-[#86B895] shrink-0">
            {realStageInfo.progressToNext}%
          </span>
        </div>

        <div
          className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden"
          role="progressbar"
          aria-valuenow={realStageInfo.progressToNext}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Tiến trình nuôi Cây Tri Thức sang giai đoạn kế tiếp"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3F7A56] to-[#6DA46C] dark:from-[#5C9670] dark:to-[#8DC088] transition-all duration-500 ease-out"
            style={{
              width: `${realStageInfo.progressToNext > 0 ? Math.max(4, realStageInfo.progressToNext) : 0}%`,
            }}
          />
        </div>
      </div>

      {/* 4. Compact Today's Vitality ("Sức sống hôm nay") — Warm & Zero-Guilt */}
      <div
        className={`rounded-lg border px-3 py-2.5 space-y-1 ${
          safeTodayMinutes > 0
            ? 'bg-[#F3F8F4] dark:bg-[#1B251F] border-[#D9E8DD] dark:border-[#2B3C32]'
            : 'bg-[#FAF8F4] dark:bg-[#23211E] border-[#EDE8DF] dark:border-[#2E2B27]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            className={`font-semibold ${
              safeTodayMinutes > 0
                ? 'text-[#2D5E41] dark:text-[#92C8A0]'
                : 'text-[#1C1917] dark:text-[#F2EFE9]'
            }`}
          >
            Sức sống hôm nay
          </span>
          <span className="font-sans font-medium tabular-nums text-stone-600 dark:text-stone-300">
            {safeTodayMinutes > 0
              ? `+${safeTodayMinutes} phút thật hôm nay`
              : isRestingToday
                ? 'Đang bật khiên nghỉ dưỡng'
                : 'Chưa tưới hôm nay'}
          </span>
        </div>

        <p className="text-[12.5px] text-[#1C1917] dark:text-[#EFECE6] leading-relaxed">
          {safeTodayMinutes > 0
            ? `Cây đã đón trọn ${safeTodayMinutes} phút tập trung thật hôm nay — tán lá đang xanh khỏe lắm. ${warmNote}`
            : isRestingToday
              ? `Hôm nay ${userLower} đang nghỉ dưỡng giữ nhịp nên cứ thả lỏng thật thoải mái nhé — cây vẫn bình yên giữ sức chờ ${userLower} quay lại.`
              : `Cây đang nhẹ nhàng chờ một phiên 15 phút để đón nước mát hôm nay. Cứ mở một bước thật nhỏ cùng ${companionName.toLowerCase()} nhé.`}
        </p>

        {safeTodayMinutes === 0 && !isRestingToday && onStartGuidedSession && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={onStartGuidedSession}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E5E42] dark:text-[#8FC49D] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>Bắt đầu 15 phút tưới cây ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
