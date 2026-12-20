import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Brain, Check, ChevronDown, Lightbulb, Scale, Sparkles, X, Zap } from 'lucide-react';
import {
  AIModelRoleTag,
  ConcreteGeminiModelId,
  GEMINI_MODELS,
  GeminiModelId,
  getAIModelDefinition,
} from '../types';
import { AIStatus } from '../services/aiClient';
import { playSoftTap } from '../utils/audio';

export const AUTO_MODEL_LABEL = 'Auto ✨ · Tự động chọn thông minh';
export const AUTO_MODEL_SHORT_DESC =
  'Tự chọn Helium (siêu nhanh) · Neon (cân bằng) · Carbon (suy luận sâu nhất)';
export const MANUAL_MODELS_DIVIDER_LABEL = 'Chọn thủ công (3 model Google Gemini)';

export const ROLE_TAG_STYLES: Record<AIModelRoleTag, string> = {
  'Khuyên dùng':
    'bg-amber-100/90 text-amber-900 border-amber-300/90 dark:bg-amber-950/75 dark:text-amber-200 dark:border-amber-700/75',
  'Nhanh nhất':
    'bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/70',
  'Cân bằng':
    'bg-blue-50 text-blue-800 border-blue-200/90 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/70',
  'Suy luận sâu nhất':
    'bg-violet-50 text-violet-800 border-violet-200/90 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-700/70',
};

export interface ModelVisualConfig {
  icon: React.ComponentType<{ className?: string }>;
  dotClass: string;
  iconBoxClass: string;
  badgeClass: string;
  selectedCardClass: string;
  checkClass: string;
  tierOrderLabel: string;
}

export const MODEL_VISUAL_META: Record<ConcreteGeminiModelId, ModelVisualConfig> = {
  'gemini-helium': {
    icon: Zap,
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    iconBoxClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/55 dark:text-emerald-300 dark:border-emerald-800/70',
    badgeClass: ROLE_TAG_STYLES['Nhanh nhất'],
    selectedCardClass:
      'border-emerald-600/85 dark:border-emerald-400/85 bg-emerald-50/55 dark:bg-emerald-950/25 shadow-[0_1px_4px_rgba(16,185,129,0.12)]',
    checkClass: 'text-emerald-700 dark:text-emerald-300',
    tierOrderLabel: 'Nhanh',
  },
  'gemini-4-neon': {
    icon: Scale,
    dotClass: 'bg-blue-500 dark:bg-blue-400',
    iconBoxClass:
      'bg-blue-50 text-blue-700 border-blue-200/90 dark:bg-blue-950/55 dark:text-blue-300 dark:border-blue-800/70',
    badgeClass: ROLE_TAG_STYLES['Cân bằng'],
    selectedCardClass:
      'border-blue-600/85 dark:border-blue-400/85 bg-blue-50/55 dark:bg-blue-950/25 shadow-[0_1px_4px_rgba(59,130,246,0.12)]',
    checkClass: 'text-blue-700 dark:text-blue-300',
    tierOrderLabel: 'Cân bằng',
  },
  'gemini-4-carbon': {
    icon: Brain,
    dotClass: 'bg-violet-500 dark:bg-violet-400',
    iconBoxClass:
      'bg-violet-50 text-violet-700 border-violet-200/90 dark:bg-violet-950/55 dark:text-violet-300 dark:border-violet-800/70',
    badgeClass: ROLE_TAG_STYLES['Suy luận sâu nhất'],
    selectedCardClass:
      'border-violet-600/85 dark:border-violet-400/85 bg-violet-50/55 dark:bg-violet-950/25 shadow-[0_1px_4px_rgba(139,92,246,0.12)]',
    checkClass: 'text-violet-700 dark:text-violet-300',
    tierOrderLabel: 'Mạnh nhất',
  },
};

export function renderModelWhenToUse(modelId: GeminiModelId, fallbackText: string): React.ReactNode {
  if (modelId === 'gemini-4-carbon') {
    return 'Model mạnh nhất của Google — giải Toán khó, debug C++ phức tạp, chứng minh & phân tích ảnh đề thi.';
  }
  return fallbackText;
}

export interface AIModelPickerProps {
  value: GeminiModelId;
  onChange: (model: GeminiModelId) => void;
  onOpenAdvisor?: () => void;
  aiStatus?: Partial<AIStatus> | null;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  align?: 'left' | 'right';
  ariaLabel?: string;
  id?: string;
}

interface PopoverCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export const AIModelPicker: React.FC<AIModelPickerProps> = ({
  value,
  onChange,
  onOpenAdvisor,
  size = 'md',
  fullWidth = false,
  align = 'right',
  ariaLabel = 'Chọn model AI',
  id,
}) => {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const activeModelDef = useMemo(() => getAIModelDefinition(value), [value]);
  const concreteModels = useMemo(
    () => GEMINI_MODELS.filter((m) => m.id !== 'auto'),
    []
  );
  const isAutoSelected = activeModelDef.id === 'auto';
  const activeVisual = isAutoSelected
    ? null
    : MODEL_VISUAL_META[activeModelDef.id as ConcreteGeminiModelId];

  const updatePosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 640;
    setIsMobile(mobile);

    if (mobile || !triggerRef.current) {
      setCoords(null);
      return;
    }

    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.min(416, vw - 24);
    let left = align === 'left' ? rect.left : rect.right - width;
    left = Math.max(12, Math.min(left, vw - width - 12));

    const maxViewportHeight = Math.round(vh * 0.82);
    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    if (spaceBelow >= 420 || spaceBelow >= spaceAbove) {
      setCoords({
        top: rect.bottom + 6,
        left,
        width,
        maxHeight: Math.min(maxViewportHeight, Math.max(300, spaceBelow)),
      });
    } else {
      setCoords({
        bottom: vh - rect.top + 6,
        left,
        width,
        maxHeight: Math.min(maxViewportHeight, Math.max(300, spaceAbove)),
      });
    }
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleResize = () => updatePosition();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize, true);
    };
  }, [open, updatePosition]);

  const handleSelect = (modelId: GeminiModelId) => {
    playSoftTap();
    onChange(modelId);
    setOpen(false);
  };

  const handleOpenAdvisorClick = () => {
    playSoftTap();
    setOpen(false);
    onOpenAdvisor?.();
  };

  const triggerSizeClasses =
    size === 'sm'
      ? 'px-2 py-1 text-[11px] rounded-lg gap-1.5'
      : 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5';

  const popoverContent = (
    <>
      {/* Clean Header */}
      <div className="px-3.5 py-2 border-b border-[#E6E2DA] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-blue-500 dark:bg-blue-400 shrink-0" />
          <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] truncate">
            Google Gemini 4
          </span>
          <span className="text-[11px] text-[#6B655E] dark:text-[#A8A29E] tabular-nums shrink-0">
            · Auto + 3 model
          </span>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng bộ chọn model AI"
            className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F4F1EA] hover:bg-[#F2EFE9] dark:hover:bg-[#272421] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 2 Distinct Sections: Auto ✨ (Top Featured) + Manual 3 Gemini 4 Models */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-2">
        {/* Section 1: Featured Auto Smart Routing Card */}
        <button
          type="button"
          onClick={() => handleSelect('auto')}
          className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
            isAutoSelected
              ? 'border-amber-600/85 dark:border-amber-400/85 bg-amber-50/80 dark:bg-amber-950/35 shadow-[0_1px_4px_rgba(245,158,11,0.15)]'
              : 'border-amber-300/85 dark:border-amber-800/70 bg-amber-50/35 dark:bg-amber-950/15 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-amber-50/65 dark:hover:bg-amber-950/25'
          }`}
        >
          <div className="flex flex-nowrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1C1917] dark:text-[#F4F1EA] min-w-0 flex-1">
              <span className="w-5 h-5 rounded-md border border-amber-300/90 dark:border-amber-700/70 bg-amber-100/90 dark:bg-amber-950/70 flex items-center justify-center shrink-0">
                <Sparkles className="w-3 h-3 text-amber-700 dark:text-amber-300" />
              </span>
              <span className="truncate">{AUTO_MODEL_LABEL}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <span
                className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-none whitespace-nowrap ${ROLE_TAG_STYLES['Khuyên dùng']}`}
              >
                Khuyên dùng
              </span>
              {isAutoSelected && (
                <Check
                  className="w-3.5 h-3.5 text-amber-800 dark:text-amber-300 shrink-0"
                  aria-label="Đang chọn"
                />
              )}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#44403C] dark:text-[#D6D1C8]">
            {AUTO_MODEL_SHORT_DESC}
          </p>
        </button>

        {/* Clean Divider: Chọn thủ công (3 model Gemini 4) */}
        <div className="flex items-center gap-2 px-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider leading-none text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap">
            {MANUAL_MODELS_DIVIDER_LABEL}
          </span>
          <span className="flex-1 h-px bg-[#E2DDD4] dark:bg-[#2F2C28]" />
        </div>

        {/* Section 2: 3 Concrete Google Gemini 4 Cards (Nhanh → Cân bằng → Mạnh nhất) */}
        <div className="space-y-1.5">
          {concreteModels.map((model) => {
            const concreteId = model.id as ConcreteGeminiModelId;
            const visual = MODEL_VISUAL_META[concreteId];
            const TierIcon = visual.icon;
            const isSelected = activeModelDef.id === model.id;

            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleSelect(model.id)}
                className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? visual.selectedCardClass
                    : 'border-[#E6E2DA] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#C9C3B7] dark:hover:border-[#44403A] hover:bg-[#FCFBF8] dark:hover:bg-[#22201D]'
                }`}
              >
                <div className="flex flex-nowrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${visual.iconBoxClass}`}
                    >
                      <TierIcon className="w-3 h-3" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                      {model.label}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-none whitespace-nowrap ${visual.badgeClass}`}
                    >
                      {model.roleBadge}
                    </span>
                    {isSelected && (
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 ${visual.checkClass}`}
                        aria-label="Đang chọn"
                      />
                    )}
                  </span>
                </div>

                <p className="mt-1 pl-7 text-[11px] leading-snug text-[#44403C] dark:text-[#D6D1C8]">
                  {renderModelWhenToUse(model.id, model.shortTagline)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Footer: Chọn theo nhu cầu 💡 */}
      {onOpenAdvisor && (
        <div className="p-2 border-t border-[#E6E2DA] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1C1B19] shrink-0">
          <button
            type="button"
            onClick={handleOpenAdvisorClick}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/85 dark:bg-amber-950/35 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/85 dark:hover:bg-amber-900/45 transition-colors cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
            <span>Chọn theo nhu cầu 💡</span>
          </button>
        </div>
      )}
    </>
  );

  const triggerDisplayLabel = isAutoSelected
    ? fullWidth
      ? AUTO_MODEL_LABEL
      : 'Auto ✨'
    : fullWidth
      ? activeModelDef.label
      : activeModelDef.shortLabel;

  const triggerTitle = isAutoSelected
    ? `${AUTO_MODEL_LABEL} · ${AUTO_MODEL_SHORT_DESC}`
    : `${activeModelDef.label} (${activeModelDef.roleBadge}) · ${activeModelDef.shortTagline}`;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => {
          playSoftTap();
          setOpen((prev) => !prev);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={triggerTitle}
        className={`inline-flex items-center border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-[#C9C3B7] dark:hover:border-[#44403A] text-[#1C1917] dark:text-[#F2EFE9] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]/30 dark:focus-visible:ring-[#F2EFE9]/30 ${triggerSizeClasses} ${
          fullWidth ? 'w-full min-w-0 overflow-hidden justify-between px-3 py-2 text-xs' : 'shrink-0 max-w-full'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 overflow-hidden">
          {isAutoSelected ? (
            <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
          ) : (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                activeVisual ? activeVisual.dotClass : 'bg-blue-500'
              }`}
            />
          )}
          <span
            className={
              fullWidth
                ? 'truncate font-semibold'
                : 'truncate max-w-[104px] sm:max-w-[144px]'
            }
          >
            {triggerDisplayLabel}
          </span>
          {fullWidth && (
            <span
              className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-none shrink-0 whitespace-nowrap ${
                isAutoSelected
                  ? ROLE_TAG_STYLES['Khuyên dùng']
                  : ROLE_TAG_STYLES[activeModelDef.roleTag]
              }`}
            >
              {isAutoSelected ? 'Khuyên dùng' : activeModelDef.roleBadge}
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#6B655E] dark:text-[#9B958C] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[110]">
            {/* Backdrop / click-outside */}
            <div
              className={
                isMobile
                  ? 'fixed inset-0 bg-black/45 backdrop-blur-[1px] overscroll-contain'
                  : 'fixed inset-0 bg-transparent'
              }
              onClick={() => setOpen(false)}
            />

            {isMobile ? (
              <div
                ref={popoverRef}
                role="dialog"
                aria-modal="true"
                aria-label="Chọn model AI"
                onClick={(e) => e.stopPropagation()}
                className="fixed inset-x-0 bottom-0 z-[111] max-h-[82dvh] flex flex-col rounded-t-2xl border-t border-[#E2DDD4] dark:border-[#302D29] bg-[#FAF8F4] dark:bg-[#141312] shadow-2xl overflow-hidden"
              >
                <div className="flex justify-center pt-2 pb-0.5 bg-[#FFFFFF] dark:bg-[#1C1B19] shrink-0">
                  <div className="w-9 h-1 rounded-full bg-[#D8D3C8] dark:bg-[#3A3631]" />
                </div>
                {popoverContent}
              </div>
            ) : (
              coords && (
                <div
                  ref={popoverRef}
                  role="dialog"
                  aria-label="Chọn model AI"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    top: coords.top,
                    bottom: coords.bottom,
                    left: coords.left,
                    width: coords.width,
                    maxHeight: coords.maxHeight,
                  }}
                  className="fixed z-[111] max-h-[82vh] flex flex-col rounded-2xl border border-[#DFD9CE] dark:border-[#322F2A] bg-[#FAF8F4] dark:bg-[#141312] shadow-[0_18px_48px_rgba(28,25,23,0.16)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.55)] overflow-hidden"
                >
                  {popoverContent}
                </div>
              )
            )}
          </div>,
          document.body
        )}
    </>
  );
};
