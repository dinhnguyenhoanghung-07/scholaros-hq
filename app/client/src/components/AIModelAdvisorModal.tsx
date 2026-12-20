import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Check,
  Compass,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Palette,
  Scale,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  ConcreteGeminiModelId,
  GEMINI_MODELS,
  GeminiModelId,
  getAIModelDefinition,
} from '../types';
import { AIStatus } from '../services/aiClient';
import {
  AUTO_MODEL_LABEL,
  AUTO_MODEL_SHORT_DESC,
  MANUAL_MODELS_DIVIDER_LABEL,
  MODEL_VISUAL_META,
  ROLE_TAG_STYLES,
  renderModelWhenToUse,
} from './AIModelPicker';

interface StudyScenario {
  id: string;
  title: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  iconStyle: string;
  selectedCardClass: string;
  checkClass: string;
  modelId: GeminiModelId;
}

const STUDY_SCENARIOS: StudyScenario[] = [
  {
    id: 'auto-smart',
    title: 'Tự động chọn thông minh',
    tagline: AUTO_MODEL_SHORT_DESC,
    icon: Sparkles,
    iconStyle:
      'bg-amber-100/90 text-amber-800 border-amber-300/90 dark:bg-amber-950/65 dark:text-amber-300 dark:border-amber-700/70',
    selectedCardClass:
      'border-amber-600/85 dark:border-amber-400/85 bg-amber-50/75 dark:bg-amber-950/30 shadow-[0_1px_4px_rgba(245,158,11,0.14)]',
    checkClass: 'text-amber-800 dark:text-amber-300',
    modelId: 'auto',
  },
  {
    id: 'fast-lookup',
    title: 'Hỏi nhanh, Dịch & Tóm tắt',
    tagline: 'Gemini Helium mới — thay thế Hydrogen, hỏi nhanh định nghĩa, dịch & tóm tắt siêu tốc, tiết kiệm token.',
    icon: Zap,
    iconStyle: MODEL_VISUAL_META['gemini-helium'].iconBoxClass,
    selectedCardClass: MODEL_VISUAL_META['gemini-helium'].selectedCardClass,
    checkClass: MODEL_VISUAL_META['gemini-helium'].checkClass,
    modelId: 'gemini-helium',
  },
  {
    id: 'balanced-study',
    title: 'Học hằng ngày, Code & Tác vụ',
    tagline: 'Cân bằng giữa Helium và Carbon — học bài Feynman/Socratic, viết code & hoàn thành tác vụ mượt mà.',
    icon: Scale,
    iconStyle: MODEL_VISUAL_META['gemini-4-neon'].iconBoxClass,
    selectedCardClass: MODEL_VISUAL_META['gemini-4-neon'].selectedCardClass,
    checkClass: MODEL_VISUAL_META['gemini-4-neon'].checkClass,
    modelId: 'gemini-4-neon',
  },
  {
    id: 'deep-reasoning',
    title: 'Toán khó, Debug C++ & Ảnh đề thi',
    tagline: 'Model mạnh nhất của Google — giải Toán khó, debug C++ phức tạp, chứng minh & phân tích ảnh đề thi.',
    icon: Brain,
    iconStyle: MODEL_VISUAL_META['gemini-4-carbon'].iconBoxClass,
    selectedCardClass: MODEL_VISUAL_META['gemini-4-carbon'].selectedCardClass,
    checkClass: MODEL_VISUAL_META['gemini-4-carbon'].checkClass,
    modelId: 'gemini-4-carbon',
  },
];

type AdvisorTabId = 'purpose' | 'models';

interface AIModelAdvisorModalProps {
  open: boolean;
  onClose: () => void;
  activeModel: GeminiModelId;
  onSelectModel: (model: GeminiModelId, scenarioTitle?: string) => void;
  onSelectNanoBanana?: () => void;
  userName?: string;
  companionName?: string;
  aiStatus?: Partial<AIStatus> | null;
}

export const AIModelAdvisorModal: React.FC<AIModelAdvisorModalProps> = ({
  open,
  onClose,
  activeModel,
  onSelectModel,
  onSelectNanoBanana,
}) => {
  const [activeTab, setActiveTab] = useState<AdvisorTabId>('purpose');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const activeModelDef = useMemo(() => getAIModelDefinition(activeModel), [activeModel]);
  const concreteModels = useMemo(() => GEMINI_MODELS.filter((m) => m.id !== 'auto'), []);
  const isAutoSelected = activeModelDef.id === 'auto';

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[115] bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chọn model Google Gemini 4 theo nhu cầu"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl max-h-[86dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E2DDD4] dark:border-[#302D29] bg-[#FAF8F4] dark:bg-[#141312] shadow-2xl overflow-hidden"
      >
        {/* Crisp Header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-[#E6E2DA] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/45 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F4F1EA] leading-tight truncate">
                  Chọn model Google Gemini 4
                </h2>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8B2A8] truncate">
                  Đang dùng:{' '}
                  <span className="font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                    {activeModelDef.label}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F4F1EA] hover:bg-[#F2EFE9] dark:hover:bg-[#272421] shrink-0 transition-colors cursor-pointer"
              aria-label="Đóng gợi ý chọn AI"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Chế độ chọn model AI"
            className="grid grid-cols-2 sm:inline-flex gap-1 p-1 rounded-lg bg-[#F2EFE9] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2C2926]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'purpose'}
              onClick={() => setActiveTab('purpose')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'purpose'
                  ? 'bg-[#FFFFFF] dark:bg-[#252320] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Theo nhu cầu</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'models'}
              onClick={() => setActiveTab('models')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'models'
                  ? 'bg-[#FFFFFF] dark:bg-[#252320] text-[#1C1917] dark:text-[#F4F1EA] shadow-sm'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Auto + 3 Model Gemini 4</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
          {activeTab === 'purpose' ? (
            <div role="tabpanel" aria-label="Theo nhu cầu" className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STUDY_SCENARIOS.map((scenario) => {
                  const Icon = scenario.icon;
                  const model = getAIModelDefinition(scenario.modelId);
                  const isSelected = activeModelDef.id === model.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => {
                        onSelectModel(model.id, scenario.title);
                        onClose();
                      }}
                      className={`text-left p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? scenario.selectedCardClass
                          : 'border-[#E6E2DA] dark:border-[#302D29] bg-[#FFFFFF] dark:bg-[#1E1C1A] hover:border-[#C9C3B7] dark:hover:border-[#44403A]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${scenario.iconStyle}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-[13px] font-semibold text-[#1C1917] dark:text-[#F4F1EA] leading-snug truncate">
                              {scenario.title}
                            </h3>
                            {isSelected && (
                              <Check className={`w-3.5 h-3.5 shrink-0 ${scenario.checkClass}`} />
                            )}
                          </div>
                          <p className="text-[11px] text-[#44403C] dark:text-[#D6D1C8] mt-0.5 leading-snug">
                            {renderModelWhenToUse(model.id, scenario.tagline)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#2C2926]">
                        <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] truncate min-w-0">
                          {model.id === 'auto' ? 'Auto ✨' : model.label}
                        </span>
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold leading-none whitespace-nowrap shrink-0 ${ROLE_TAG_STYLES[model.roleTag]}`}
                        >
                          {model.roleBadge}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {onSelectNanoBanana && (
                <div className="p-3.5 rounded-xl border border-amber-300/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-[#211C14] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg border border-amber-300/80 dark:border-amber-700/70 bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <Palette className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[13px] font-semibold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                        Vẽ sơ đồ &amp; hình minh họa học tập
                      </h3>
                      <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA] truncate">
                        Tạo ảnh 1K–8K, nền trong suốt PNG RGBA &amp; sơ đồ SVG với Nano Banana 3
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectNanoBanana();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-400/80 dark:border-amber-700 bg-amber-100/85 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 text-xs font-medium hover:bg-amber-200/75 dark:hover:bg-amber-900/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Mở Nano Banana 3</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              role="tabpanel"
              aria-label="Auto + 3 Model Gemini 4"
              className="space-y-3"
            >
              {/* Featured Top Card: Auto ✨ · Tự động chọn thông minh */}
              <button
                type="button"
                onClick={() => {
                  onSelectModel('auto', AUTO_MODEL_LABEL);
                  onClose();
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isAutoSelected
                    ? 'border-amber-600/85 dark:border-amber-400/85 bg-amber-50/80 dark:bg-amber-950/35 shadow-[0_1px_4px_rgba(245,158,11,0.15)]'
                    : 'border-amber-300/85 dark:border-amber-800/70 bg-amber-50/35 dark:bg-amber-950/15 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-amber-50/65 dark:hover:bg-amber-950/25'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg border border-amber-300/90 dark:border-amber-700/70 bg-amber-100/90 dark:bg-amber-950/70 flex items-center justify-center shrink-0">
                      <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                    </span>
                    <span className="text-[13px] font-semibold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                      {AUTO_MODEL_LABEL}
                    </span>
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
                <p className="mt-1.5 pl-8 text-xs text-[#44403C] dark:text-[#D6D1C8] leading-snug">
                  {AUTO_MODEL_SHORT_DESC}
                </p>
                <p className="mt-2 pl-8 text-[10px] font-mono text-[#6B655E] dark:text-[#A39D94]">
                  auto · tự định tuyến không tốn thêm token
                </p>
              </button>

              {/* Clean Divider: Chọn thủ công (3 model Gemini 4) */}
              <div className="flex items-center gap-2 px-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap">
                  {MANUAL_MODELS_DIVIDER_LABEL}
                </span>
                <span className="flex-1 h-px bg-[#E2DDD4] dark:bg-[#2F2C28]" />
              </div>

              {/* 3 Tiered Manual Model Cards: Helium -> Neon -> Carbon */}
              <div className="space-y-2">
                {concreteModels.map((model) => {
                  const concreteId = model.id as ConcreteGeminiModelId;
                  const visual = MODEL_VISUAL_META[concreteId];
                  const TierIcon = visual.icon;
                  const isSelected = activeModelDef.id === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => {
                        onSelectModel(model.id, model.label);
                        onClose();
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? visual.selectedCardClass
                          : 'border-[#E6E2DA] dark:border-[#302D29] bg-[#FFFFFF] dark:bg-[#1E1C1A] hover:border-[#C9C3B7] dark:hover:border-[#44403A]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${visual.iconBoxClass}`}
                          >
                            <TierIcon className="w-3.5 h-3.5" />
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

                      <p className="mt-1.5 pl-8 text-xs text-[#44403C] dark:text-[#D6D1C8] leading-snug">
                        {renderModelWhenToUse(model.id, model.shortTagline)}
                      </p>

                      <p className="mt-2 pl-8 text-[10px] font-mono text-[#6B655E] dark:text-[#A39D94]">
                        {model.id}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ModelAdvisorToastProps {
  message: string | null;
  onDismiss: () => void;
}

export const ModelAdvisorToast: React.FC<ModelAdvisorToastProps> = ({ message, onDismiss }) => {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[140] max-w-sm px-4 py-2.5 rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] shadow-lg flex items-center gap-2"
    >
      <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
      <span className="leading-snug">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="p-0.5 text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer shrink-0"
        aria-label="Đóng thông báo"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
