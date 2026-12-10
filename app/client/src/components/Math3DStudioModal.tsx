import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Camera,
  Check,
  Globe,
  Loader2,
  Send,
  Sparkles,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import { GeminiModelId, Math3DSceneSpec } from '../types';
import { MATH_3D_PRESETS, sanitizeMath3DScene } from '../utils/math3dEngine';
import { Math3DViewerCanvas } from './Math3DViewerCanvas';
import {
  cancelGenieSession,
  createGenieSession,
  generateMath3DScene,
  resolveAiUrl,
} from '../services/aiClient';
import { playSoftTap } from '../utils/audio';

interface Math3DStudioModalProps {
  open: boolean;
  onClose: () => void;
  initialPrompt?: string;
  initialScene?: Math3DSceneSpec | null;
  subjectHint?: string;
  aiModel: GeminiModelId;
  companionName: string;
  onInsertSceneToTutor?: (scene: Math3DSceneSpec) => void;
  onCaptureSnapshotToTutor: (payload: {
    imageDataUrl: string;
    title: string;
    summaryText: string;
  }) => void;
}

type StudioTab = 'math3d' | 'genie4';

const GENIE_KEY_MAP: Record<string, string> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

export const Math3DStudioModal: React.FC<Math3DStudioModalProps> = ({
  open,
  onClose,
  initialPrompt,
  initialScene,
  subjectHint,
  aiModel,
  companionName,
  onInsertSceneToTutor,
  onCaptureSnapshotToTutor,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('math3d');

  // --- Tab 1: Gemini 4 Math 3D state ---
  const [prompt, setPrompt] = useState(
    initialPrompt ||
      'Vẽ hình chóp tứ giác đều S.ABCD tâm O, đường cao SO và thiết diện song song đáy qua trung điểm M của SA'
  );
  const [refineMode, setRefineMode] = useState(false);
  const [currentScene, setCurrentScene] = useState<Math3DSceneSpec>(
    () => initialScene || MATH_3D_PRESETS[0]
  );
  const [generating3D, setGenerating3D] = useState(false);
  const [math3dError, setMath3dError] = useState<string | null>(null);
  const [insertedToast, setInsertedToast] = useState(false);

  // --- Tab 2: Google Genie 4 Paid World Lab state ---
  const [geniePrompt, setGeniePrompt] = useState(
    'First-person view inside an illuminated glass mathematics pavilion with floating giant geometric polyhedrons, coordinate beams glowing gently in space, subtle wooden footsteps.'
  );
  const [genieSteerText, setGenieSteerText] = useState('');
  const [genieCapSeconds, setGenieCapSeconds] = useState<20 | 30 | 60 | 90>(30);
  const [genieAckCost, setGenieAckCost] = useState(false);
  const [genieStatus, setGenieStatus] = useState<
    'idle' | 'connecting' | 'live' | 'stopping' | 'error'
  >('idle');
  const [genieTransportMode, setGenieTransportMode] = useState<'webrtc' | 'websocket'>('webrtc');
  const [genieError, setGenieError] = useState<string | null>(null);
  const [genieElapsed, setGenieElapsed] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const genieSessionRef = useRef<{
    send: (payload: unknown) => Promise<void>;
    complete: () => Promise<void>;
    cancel: () => Promise<void>;
  } | null>(null);
  const genieInteractionIdRef = useRef<string | null>(null);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const genieTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt.trim());
    }
    if (initialScene) {
      setCurrentScene(sanitizeMath3DScene(initialScene));
    }
  }, [open, initialPrompt, initialScene]);

  const stopGenieWorld = useCallback(async () => {
    if (genieTimerRef.current) {
      window.clearInterval(genieTimerRef.current);
      genieTimerRef.current = null;
    }

    const session = genieSessionRef.current;
    const interactionId = genieInteractionIdRef.current;
    if (!session && !interactionId) {
      setGenieStatus((prev) => (prev === 'error' ? prev : 'idle'));
      return;
    }

    setGenieStatus('stopping');
    for (const input of heldKeysRef.current) {
      if (session) {
        await session
          .send({ event_type: 'user_action', action: 'key_up', input })
          .catch(() => {});
      }
    }
    heldKeysRef.current.clear();

    if (session) {
      await session.complete().catch(async () => {
        await session.cancel().catch(() => {});
      });
    }
    if (interactionId) {
      await cancelGenieSession(interactionId).catch(() => {});
    }

    genieSessionRef.current = null;
    genieInteractionIdRef.current = null;
    setGenieStatus('idle');
  }, []);

  // Ensure Genie 4 billing ALWAYS terminates when modal closes or page unloads
  useEffect(() => {
    if (!open && (genieSessionRef.current || genieInteractionIdRef.current)) {
      void stopGenieWorld();
    }
  }, [open, stopGenieWorld]);

  useEffect(() => {
    const handlePageHide = () => {
      const id = genieInteractionIdRef.current;
      if (id && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        try {
          const blob = new Blob([JSON.stringify({ interactionId: id })], {
            type: 'text/plain',
          });
          navigator.sendBeacon(resolveAiUrl('/api/ai/genie/cancel'), blob);
        } catch {
          // ignore beacon failures
        }
      }
      if (genieSessionRef.current) {
        void genieSessionRef.current.complete().catch(() => {});
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      if (genieSessionRef.current || genieInteractionIdRef.current) {
        void stopGenieWorld();
      }
    };
  }, [stopGenieWorld]);

  // Safety auto-stop cap timer while Genie 4 is live
  useEffect(() => {
    if (genieStatus !== 'live') return;
    if (genieElapsed >= genieCapSeconds) {
      void stopGenieWorld();
    }
  }, [genieStatus, genieElapsed, genieCapSeconds, stopGenieWorld]);

  // Non-repeating WASD + Arrow key controls during live Genie 4 session
  useEffect(() => {
    if (!open || activeTab !== 'genie4' || genieStatus !== 'live') return;

    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.repeat) return;
      const input = GENIE_KEY_MAP[e.code];
      if (!input || heldKeysRef.current.has(input)) return;
      e.preventDefault();
      heldKeysRef.current.add(input);
      void genieSessionRef.current
        ?.send({ event_type: 'user_action', action: 'key_down', input })
        .catch(() => {});
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const input = GENIE_KEY_MAP[e.code];
      if (!input || !heldKeysRef.current.delete(input)) return;
      e.preventDefault();
      void genieSessionRef.current
        ?.send({ event_type: 'user_action', action: 'key_up', input })
        .catch(() => {});
    };

    const releaseAll = () => {
      for (const input of heldKeysRef.current) {
        void genieSessionRef.current
          ?.send({ event_type: 'user_action', action: 'key_up', input })
          .catch(() => {});
      }
      heldKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      releaseAll();
    };
  }, [open, activeTab, genieStatus]);

  // Close with Esc (stopping Genie if idle or confirming)
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void stopGenieWorld().finally(() => onClose());
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose, stopGenieWorld]);

  if (!open) return null;

  const handleGenerateMath3D = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = prompt.trim();
    if (!clean || generating3D) return;
    playSoftTap();
    setGenerating3D(true);
    setMath3dError(null);
    try {
      const resp = await generateMath3DScene({
        prompt: clean,
        currentScene: refineMode ? currentScene : null,
        subjectHint,
        model: aiModel,
      });
      setCurrentScene(sanitizeMath3DScene(resp.scene, clean));
    } catch (err) {
      setMath3dError(
        err instanceof Error ? err.message : 'Không tạo được hình 3D lúc này. Anh thử lại nhé.'
      );
    } finally {
      setGenerating3D(false);
    }
  };

  const handleStartGenie4 = async () => {
    const cleanPrompt = geniePrompt.trim();
    if (!cleanPrompt || !genieAckCost || genieStatus === 'connecting' || genieStatus === 'live') {
      return;
    }

    playSoftTap();
    setGenieError(null);
    setGenieStatus('connecting');
    setGenieElapsed(0);

    try {
      const { interactionId, authToken } = await createGenieSession();
      genieInteractionIdRef.current = interactionId;

      const clientAi = new GoogleGenAI({
        apiKey: authToken,
        apiVersion: 'v1beta',
      });

      let transportUsed: 'webrtc' | 'websocket' = 'webrtc';
      let session: {
        send: (payload: unknown) => Promise<void>;
        receive: () => AsyncIterable<unknown>;
        complete: () => Promise<void>;
        cancel: () => Promise<void>;
        transport?: { setVideoElement?: (el: HTMLVideoElement | null) => void };
      };

      try {
        session = (await clientAi.interactions.connect(
          interactionId,
          { transport: 'webrtc', api_version: 'v1beta' },
          { timeout_ms: 30_000 }
        )) as unknown as typeof session;
        if (videoRef.current && session.transport?.setVideoElement) {
          session.transport.setVideoElement(videoRef.current);
        }
      } catch {
        transportUsed = 'websocket';
        session = (await clientAi.interactions.connect(
          interactionId,
          { transport: 'websocket', api_version: 'v1beta' },
          { timeout_ms: 30_000 }
        )) as unknown as typeof session;
      }

      setGenieTransportMode(transportUsed);
      genieSessionRef.current = session;

      // Single active receive loop
      void (async () => {
        try {
          for await (const rawEvent of session.receive()) {
            const ev = rawEvent as {
              event_type?: string;
              error?: { message?: string };
              delta?: { type?: string; data?: string };
            };
            if (ev.event_type === 'step.delta' && ev.delta?.type === 'video' && ev.delta.data) {
              const canvas = wsCanvasRef.current;
              if (canvas) {
                const img = new Image();
                img.onload = () => {
                  const ctx = canvas.getContext('2d');
                  if (ctx) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                };
                img.src = `data:image/jpeg;base64,${ev.delta.data}`;
              }
            } else if (ev.event_type === 'error') {
              setGenieError(ev.error?.message || 'Luồng Genie 4 gặp sự cố.');
              void stopGenieWorld();
              break;
            } else if (ev.event_type === 'interaction.completed') {
              break;
            }
          }
        } catch (streamErr) {
          console.error('Genie 4 stream closed:', streamErr);
        }
      })();

      // Mandatory initial world_setup
      await session.send({
        event_type: 'world_setup',
        world_prompt: { text: cleanPrompt },
      });

      setGenieStatus('live');
      const startedAt = Date.now();
      genieTimerRef.current = window.setInterval(() => {
        setGenieElapsed(Math.floor((Date.now() - startedAt) / 1000));
      }, 500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể khởi chạy Google Genie 4.';
      setGenieError(
        msg.toLowerCase().includes('paid') ||
          msg.includes('403') ||
          msg.includes('429') ||
          msg.toLowerCase().includes('quota')
          ? `Google Genie 4 yêu cầu Gemini API Paid Tier (${msg}). Anh có thể chuyển sang tab "Hình Học 3D (Gemini 4)" để vẽ Toán siêu rẻ với chi phí gần như 0đ nhé!`
          : msg
      );
      setGenieStatus('error');
      if (genieInteractionIdRef.current) {
        void cancelGenieSession(genieInteractionIdRef.current).catch(() => {});
        genieInteractionIdRef.current = null;
      }
      genieSessionRef.current = null;
    }
  };

  const handleSteerGenie = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = genieSteerText.trim();
    if (!clean || !genieSessionRef.current || genieStatus !== 'live') return;
    setGenieSteerText('');
    await genieSessionRef.current.send(clean).catch(() => {});
  };

  const handleTapDirection = async (input: string) => {
    if (!genieSessionRef.current || genieStatus !== 'live') return;
    await genieSessionRef.current
      .send({ event_type: 'user_action', action: 'key_click', input })
      .catch(() => {});
  };

  const handleCaptureGenieFrame = () => {
    let dataUrl = '';
    if (genieTransportMode === 'webrtc' && videoRef.current && videoRef.current.videoWidth > 0) {
      const c = document.createElement('canvas');
      c.width = videoRef.current.videoWidth;
      c.height = videoRef.current.videoHeight;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, c.width, c.height);
        dataUrl = c.toDataURL('image/png');
      }
    } else if (wsCanvasRef.current) {
      dataUrl = wsCanvasRef.current.toDataURL('image/png');
    }
    if (dataUrl) {
      onCaptureSnapshotToTutor({
        imageDataUrl: dataUrl,
        title: 'Khung hình thế giới Genie 4',
        summaryText: geniePrompt,
      });
      void stopGenieWorld().finally(() => onClose());
    }
  };

  const estCostUsd = (genieElapsed * 0.101).toFixed(2);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          void stopGenieWorld().finally(() => onClose());
        }
      }}
    >
      <div className="w-full max-w-5xl max-h-[94vh] rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-2xl flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                Xưởng AI 3D Google cho Toán học & Trực quan không gian
              </h2>
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                Chọn dựng hình tọa độ Oxyz xoay 360° chuẩn Toán (Gemini 4) hoặc bước vào thế giới 3D Genie 4
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void stopGenieWorld().finally(() => onClose())}
            className="p-1.5 rounded-lg text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#262420] cursor-pointer"
            aria-label="Đóng xưởng 3D"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('math3d')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              activeTab === 'math3d'
                ? 'bg-[#1C1917] text-[#FAF9F6] border-[#1C1917] dark:bg-[#F2EFE9] dark:text-[#141312] dark:border-[#F2EFE9]'
                : 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] border-[#E6E2DA] dark:border-[#2D2B28]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>📐 Hình Học 3D (Gemini 4 · Khuyên dùng cho Toán)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('genie4')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              activeTab === 'genie4'
                ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500'
                : 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] border-[#E6E2DA] dark:border-[#2D2B28]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>🌍 Google Genie 4 World Lab (Paid Tier · ~$6/phút)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeTab === 'math3d' ? (
            <>
              {/* Prompt form */}
              <form onSubmit={(e) => void handleGenerateMath3D(e)} className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Nhập đề bài hoặc hình cần dựng (ví dụ: hình chóp S.ABCD đáy thoi, mặt cầu Oxyz, mặt cong z = sin(x)*cos(y)...)"
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={generating3D || !prompt.trim()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    {generating3D ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                    <span>{generating3D ? 'Đang dựng mô hình 3D...' : 'Dựng hình 3D (Gemini 4)'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 text-[#57534E] dark:text-[#C7C2BA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={refineMode}
                      onChange={(e) => setRefineMode(e.target.checked)}
                      className="accent-indigo-600 rounded"
                    />
                    <span>Chỉnh sửa nối tiếp trên hình 3D đang xem (thêm nét đứt / thiết diện / điểm phụ)</span>
                  </label>
                  <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    Siêu tiết kiệm (~&lt;$0.01/hình) · Xoay miễn phí
                  </span>
                </div>
              </form>

              {/* 6 Presets */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
                  Mẫu Toán học mở nhanh (0đ)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MATH_3D_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setCurrentScene(preset);
                        setPrompt(preset.prompt);
                        setMath3dError(null);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                        currentScene.id === preset.id
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#C7C2BA] hover:border-indigo-400'
                      }`}
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>

              {math3dError && (
                <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200">
                  {math3dError}
                </div>
              )}

              {/* Interactive 3D Viewer */}
              <Math3DViewerCanvas
                scene={currentScene}
                onCaptureSnapshot={(dataUrl, sc) => {
                  onCaptureSnapshotToTutor({
                    imageDataUrl: dataUrl,
                    title: sc.title,
                    summaryText: sc.prompt,
                  });
                  onClose();
                }}
              />

              {/* Footer actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {onInsertSceneToTutor && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onInsertSceneToTutor(currentScene);
                      setInsertedToast(true);
                      window.setTimeout(() => setInsertedToast(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-indigo-400/80 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                  >
                    {insertedToast ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>
                      {insertedToast
                        ? `Đã chèn thẻ 3D vào ${companionName}`
                        : `Chèn thẻ 3D tương tác vào ${companionName}`}
                    </span>
                  </button>
                )}
              </div>
            </>
          ) : (
            /* --- TAB 2: Google Genie 4 World Lab --- */
            <div className="space-y-4">
              {/* Cost & Free-tier Warning Banner */}
              <div className="p-3.5 rounded-xl border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/85 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-100 space-y-1.5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Lưu ý chi phí & giới hạn Google Genie 4 (models/genie-4 · Interactions API WebRTC)
                    </p>
                    <p className="leading-relaxed opacity-90">
                      Genie 4 stream thế giới 3D thực tế 24 fps + âm thanh stereo 48 kHz với mức giá{' '}
                      <strong>~$0.10/giây (≈ $6.05/phút)</strong> và{' '}
                      <strong>bắt buộc Gemini API Paid Tier</strong> (tối đa 120s/phiên). Để vẽ hình
                      học chuẩn tọa độ, thiết diện & nét đứt Toán học với chi phí gần như 0đ, anh hãy
                      dùng tab <strong>Hình Học 3D (Gemini 4)</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Prompt & Safety Cap controls */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-3">
                <textarea
                  rows={2}
                  value={geniePrompt}
                  onChange={(e) => setGeniePrompt(e.target.value)}
                  disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                  placeholder="Mô tả không gian 3D anh muốn bước vào khám phá..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none disabled:opacity-60"
                />

                <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Tự ngắt an toàn:
                    </span>
                    <select
                      value={genieCapSeconds}
                      onChange={(e) =>
                        setGenieCapSeconds(Number(e.target.value) as 20 | 30 | 60 | 90)
                      }
                      disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                      className="px-2 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                    >
                      <option value={20}>20 giây (~$2.0)</option>
                      <option value={30}>30 giây (~$3.0)</option>
                      <option value={60}>60 giây (~$6.0)</option>
                      <option value={90}>90 giây (~$9.1)</option>
                    </select>
                  </div>

                  <label className="flex items-start gap-2 text-[11px] text-[#57534E] dark:text-[#C7C2BA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={genieAckCost}
                      onChange={(e) => setGenieAckCost(e.target.checked)}
                      disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                      className="mt-0.5 accent-indigo-600"
                    />
                    <span>Tôi hiểu Genie 4 tính phí Paid Tier (~$0.10/giây)</span>
                  </label>
                </div>
              </div>

              {genieError && (
                <div className="p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-xs text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-2">
                  <span>{genieError}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('math3d')}
                    className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold cursor-pointer"
                  >
                    Chuyển sang Hình Học 3D (siêu rẻ)
                  </button>
                </div>
              )}

              {/* Video / WebSocket viewport */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#0F0E0D] flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className={
                    genieStatus === 'live' && genieTransportMode === 'webrtc'
                      ? 'w-full h-full object-cover'
                      : 'hidden'
                  }
                />
                <canvas
                  ref={wsCanvasRef}
                  width={1280}
                  height={720}
                  className={
                    genieStatus === 'live' && genieTransportMode === 'websocket'
                      ? 'w-full h-full object-cover'
                      : 'hidden'
                  }
                />

                {genieStatus !== 'live' && (
                  <div className="text-center px-6 space-y-2 text-stone-300">
                    <Globe className="w-9 h-9 mx-auto text-indigo-400 opacity-85" />
                    <p className="text-sm font-medium">
                      {genieStatus === 'connecting'
                        ? 'Đang kết nối WebRTC tới Google Genie 4 (v1beta)...'
                        : 'Sẵn sàng khởi chạy thế giới tương tác Google Genie 4'}
                    </p>
                    <p className="text-xs text-stone-400">
                      Khi kết nối xong, dùng phím W A S D hoặc các nút mũi tên để di chuyển bên trong
                    </p>
                  </div>
                )}

                {genieStatus === 'live' && (
                  <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <span className="px-2.5 py-1 rounded-lg bg-black/70 text-emerald-300 text-xs font-mono">
                      LIVE {genieTransportMode.toUpperCase()} · {genieElapsed}s / {genieCapSeconds}s ·
                      ~${estCostUsd}
                    </span>
                    <div className="flex items-center gap-2 pointer-events-auto">
                      <button
                        type="button"
                        onClick={handleCaptureGenieFrame}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Chụp khung hình hỏi Em</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void stopGenieWorld()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer shadow-lg"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Dừng & Ngắt cước ngay</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Action bar & Steering */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {genieStatus !== 'live' ? (
                    <button
                      type="button"
                      disabled={!genieAckCost || !geniePrompt.trim() || genieStatus === 'connecting'}
                      onClick={() => void handleStartGenie4()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-45 cursor-pointer"
                    >
                      {genieStatus === 'connecting' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Globe className="w-4 h-4" />
                      )}
                      <span>
                        {genieStatus === 'connecting' ? 'Đang khởi tạo...' : 'Khởi chạy Genie 4'}
                      </span>
                    </button>
                  ) : (
                    <>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleTapDirection('key_a')}
                          className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] cursor-pointer"
                          title="Trái (A)"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTapDirection('key_w')}
                          className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] cursor-pointer"
                          title="Tiến (W)"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTapDirection('key_s')}
                          className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] cursor-pointer"
                          title="Lùi (S)"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTapDirection('key_d')}
                          className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] cursor-pointer"
                          title="Phải (D)"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <form onSubmit={(e) => void handleSteerGenie(e)} className="flex gap-1.5">
                        <input
                          type="text"
                          value={genieSteerText}
                          onChange={(e) => setGenieSteerText(e.target.value)}
                          placeholder="Điều hướng trực tiếp (vd: hiển thị mặt cắt ngang...)"
                          className="w-56 sm:w-72 px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
