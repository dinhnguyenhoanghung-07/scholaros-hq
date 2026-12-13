import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Box,
  Camera,
  Check,
  Copy,
  Globe,
  History,
  Image as ImageIcon,
  Loader2,
  NotebookPen,
  Ruler,
  Scissors,
  Send,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { GeminiModelId, Math3DSceneSpec, RegionCapturePayload } from '../types';
import { MATH_3D_PRESETS, sanitizeMath3DScene } from '../utils/math3dEngine';
import {
  SavedMath3DScene,
  buildMath3DNoteMarkdown,
  computeSegmentMetrics,
  deleteSavedMath3DScene,
  loadSavedMath3DScenes,
  saveMath3DScene,
} from '../utils/math3dHistoryStorage';
import { Math3DViewerCanvas } from './Math3DViewerCanvas';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  cancelGenieSession,
  createGenieSession,
  generateMath3DScene,
  resolveAiUrl,
} from '../services/aiClient';
import { readFileAsBase64 } from '../utils/helpers';
import { playSoftTap } from '../utils/audio';

interface ProblemImageDraft {
  previewUrl: string;
  base64: string;
  mimeType: string;
  extractedText?: string;
  label: string;
}

export interface Math3DWorkspaceViewProps {
  lastStudyTabLabel: string;
  onBackToStudy: () => void;
  initialPrompt?: string;
  initialScene?: Math3DSceneSpec | null;
  initialProblemCapture?: RegionCapturePayload | null;
  onConsumeInitialProblemCapture?: () => void;
  onRequestRegionCaptureFor3D: () => void;
  subjectHint?: string;
  aiModel: GeminiModelId;
  companionName: string;
  onInsertSceneToTutor?: (scene: Math3DSceneSpec) => void;
  onCaptureSnapshotToTutor: (payload: {
    imageDataUrl: string;
    title: string;
    summaryText: string;
  }) => void;
  onSaveSceneToNotes?: (payload: { title: string; content: string }) => void;
}

type StudioTab = 'math3d' | 'genie4';
type InspectorTab = 'create' | 'metrics' | 'saved';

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

const GENIE_WORLD_PRESETS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Lâu đài Đa diện pha lê',
    prompt:
      'First-person view inside a sunlit crystal mathematics pavilion with giant glowing pyramids, regular polyhedra and subtle Oxyz axis beams floating in clear air.',
  },
  {
    label: 'Phòng trưng bày Paraboloid',
    prompt:
      'Interactive architectural gallery exhibiting luminous saddle surfaces, paraboloid vaults, and contour elevation rings in warm gallery lighting.',
  },
  {
    label: 'Không gian Vector & Biến đổi tuyến tính',
    prompt:
      'Minimalist scientific chamber showing glowing 3D basis vectors i, j, k and transforming translucent parallelepiped volumes in real time.',
  },
  {
    label: 'Đô thị Đồ thị Toán rời rạc',
    prompt:
      'Elevated walkway over an illuminated 3D graph network of glowing vertex spheres connected by weighted laser bridges in calm dusk atmosphere.',
  },
];

export const Math3DWorkspaceView: React.FC<Math3DWorkspaceViewProps> = ({
  lastStudyTabLabel,
  onBackToStudy,
  initialPrompt,
  initialScene,
  initialProblemCapture,
  onConsumeInitialProblemCapture,
  onRequestRegionCaptureFor3D,
  subjectHint,
  aiModel,
  companionName,
  onInsertSceneToTutor,
  onCaptureSnapshotToTutor,
  onSaveSceneToNotes,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('math3d');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('create');

  // --- Tab 1: Gemini 4 Math 3D state ---
  const [prompt, setPrompt] = useState(
    initialPrompt ||
      'Vẽ hình chóp tứ giác đều S.ABCD tâm O, đường cao SO và thiết diện song song đáy qua trung điểm M của SA'
  );
  const [refineMode, setRefineMode] = useState(false);
  const [problemImage, setProblemImage] = useState<ProblemImageDraft | null>(null);
  const [currentScene, setCurrentScene] = useState<Math3DSceneSpec>(
    () => initialScene || MATH_3D_PRESETS[0]
  );
  const [sceneHistory, setSceneHistory] = useState<Math3DSceneSpec[]>([]);
  const [savedScenes, setSavedScenes] = useState<SavedMath3DScene[]>(() =>
    loadSavedMath3DScenes()
  );
  const [generating3D, setGenerating3D] = useState(false);
  const [math3dError, setMath3dError] = useState<string | null>(null);
  const [insertedToast, setInsertedToast] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedFormulaToast, setCopiedFormulaToast] = useState(false);
  const [savedNoteToast, setSavedNoteToast] = useState(false);
  const problemFileInputRef = useRef<HTMLInputElement | null>(null);
  const consumedCaptureIdsRef = useRef<Set<string>>(new Set());

  const segmentMetrics = useMemo(() => computeSegmentMetrics(currentScene), [currentScene]);
  const isCurrentSaved = useMemo(
    () => savedScenes.some((item) => item.id === currentScene.id),
    [savedScenes, currentScene.id]
  );

  const commitSceneUpdate = useCallback((nextScene: Math3DSceneSpec) => {
    setCurrentScene((prev) => {
      if (prev.id !== nextScene.id || prev.points.length !== nextScene.points.length) {
        setSceneHistory((hist) => [prev, ...hist].slice(0, 12));
      }
      return nextScene;
    });
  }, []);

  const handleUndoScene = () => {
    if (sceneHistory.length === 0) return;
    playSoftTap();
    const [previous, ...rest] = sceneHistory;
    setSceneHistory(rest);
    setCurrentScene(previous);
    setPrompt(previous.prompt || prompt);
  };

  const handleSaveCurrentScene = () => {
    playSoftTap();
    const nextList = saveMath3DScene(currentScene);
    setSavedScenes(nextList);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const handleDeleteSavedScene = (id: string) => {
    playSoftTap();
    setSavedScenes(deleteSavedMath3DScene(id));
  };

  const handleCopyMarkdownMetrics = async () => {
    try {
      await navigator.clipboard.writeText(buildMath3DNoteMarkdown(currentScene));
      setCopiedFormulaToast(true);
      window.setTimeout(() => setCopiedFormulaToast(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  // --- Tab 2: Google Genie 4 Paid World Lab state ---
  const [geniePrompt, setGeniePrompt] = useState(GENIE_WORLD_PRESETS[0].prompt);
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
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt.trim());
    }
    if (initialScene) {
      setCurrentScene(sanitizeMath3DScene(initialScene));
    }
  }, [initialPrompt, initialScene]);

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

  // Ensure Genie 4 billing ALWAYS terminates when leaving tab or unloading page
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
    if (activeTab !== 'genie4' || genieStatus !== 'live') return;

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
  }, [activeTab, genieStatus]);

  useEffect(() => {
    if (!initialProblemCapture) return;
    if (consumedCaptureIdsRef.current.has(initialProblemCapture.id)) {
      onConsumeInitialProblemCapture?.();
      return;
    }
    consumedCaptureIdsRef.current.add(initialProblemCapture.id);
    setActiveTab('math3d');

    const imgDraft: ProblemImageDraft = {
      previewUrl: initialProblemCapture.imageDataUrl,
      base64: initialProblemCapture.base64,
      mimeType: initialProblemCapture.mimeType,
      extractedText: initialProblemCapture.extractedText,
      label: initialProblemCapture.sourceLabel || 'Đề bài vừa khoanh',
    };
    setProblemImage(imgDraft);
    const derivedPrompt = initialProblemCapture.extractedText
      ? `Dựng mô hình 3D minh họa đề bài: ${initialProblemCapture.extractedText.slice(0, 350)}`
      : 'Đọc đề bài toán học trong ảnh vừa khoanh và dựng mô hình 3D chuẩn tọa độ Oxyz tương tác.';
    setPrompt(derivedPrompt);
    onConsumeInitialProblemCapture?.();

    setGenerating3D(true);
    setMath3dError(null);
    void generateMath3DScene({
      prompt: derivedPrompt,
      imageBase64: imgDraft.base64,
      imageMimeType: imgDraft.mimeType,
      extractedText: imgDraft.extractedText,
      subjectHint,
      model: aiModel,
    })
      .then((resp) => {
        commitSceneUpdate(sanitizeMath3DScene(resp.scene, derivedPrompt));
      })
      .catch((err) => {
        setMath3dError(
          err instanceof Error
            ? err.message
            : 'Chưa đọc được hình 3D từ vùng khoanh này. Anh bấm Dựng hình 3D lại hoặc gõ mô tả ngắn nhé.'
        );
      })
      .finally(() => {
        setGenerating3D(false);
      });
  }, [
    initialProblemCapture,
    onConsumeInitialProblemCapture,
    commitSceneUpdate,
    subjectHint,
    aiModel,
  ]);

  const handleGenerateMath3D = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = prompt.trim();
    if ((!clean && !problemImage) || generating3D) return;
    playSoftTap();
    setGenerating3D(true);
    setMath3dError(null);
    try {
      const resp = await generateMath3DScene({
        prompt: clean,
        currentScene: refineMode ? currentScene : null,
        imageBase64: problemImage?.base64,
        imageMimeType: problemImage?.mimeType,
        extractedText: problemImage?.extractedText,
        subjectHint,
        model: aiModel,
      });
      commitSceneUpdate(sanitizeMath3DScene(resp.scene, clean || 'Mô hình 3D từ ảnh đề bài'));
    } catch (err) {
      setMath3dError(
        err instanceof Error ? err.message : 'Không tạo được hình 3D lúc này. Anh thử lại nhé.'
      );
    } finally {
      setGenerating3D(false);
    }
  };

  const attachProblemImageFile = async (file: File, labelHint?: string) => {
    if (!file.type.startsWith('image/')) return;
    try {
      const parsed = await readFileAsBase64(file);
      const mimeType = parsed.mimeType || file.type || 'image/png';
      setProblemImage({
        previewUrl: `data:${mimeType};base64,${parsed.base64}`,
        base64: parsed.base64,
        mimeType,
        label: labelHint || parsed.name || file.name || 'Ảnh đề Toán vừa dán',
      });
      setMath3dError(null);
    } catch {
      setMath3dError('Không đọc được ảnh đề bài này. Anh thử chọn lại ảnh PNG/JPG nhé.');
    }
  };

  const handlePasteProblemImage = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) {
          e.preventDefault();
          void attachProblemImageFile(f, 'Ảnh đề dán Ctrl+V');
          return;
        }
      }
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
    }
  };

  const estCostUsd = (genieElapsed * 0.101).toFixed(2);

  return (
    <div
      onPaste={handlePasteProblemImage}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 space-y-5 text-[#1C1917] dark:text-[#F2EFE9]"
    >
      {/* Calm Workspace Header Card — 100% Solid Surface */}
      <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 shadow-[0_2px_10px_rgba(28,25,23,0.04)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                void stopGenieWorld().finally(() => onBackToStudy());
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại {lastStudyTabLabel}</span>
            </button>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/70 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
              <Box className="w-3 h-3" />
              <span>Không gian 3D riêng biệt</span>
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Xưởng AI 3D cho Toán học &amp; Không gian tương tác
          </h2>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
            Tách riêng thành phòng 3D thoáng mắt: xoay hệ trục Oxyz sắc nét hoặc bước vào Google Genie 4 Lab.
          </p>
        </div>

        {/* Clean Segmented Mode Switcher (no orange focus ring) */}
        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] self-start lg:self-center">
          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setActiveTab('math3d');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
              activeTab === 'math3d'
                ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] shadow-sm'
                : 'text-[#57534E] dark:text-[#B8B2A8] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>📐 Hình Học 3D (Gemini 4)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              setActiveTab('genie4');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
              activeTab === 'genie4'
                ? 'bg-indigo-600 text-white dark:bg-indigo-500 shadow-sm'
                : 'text-[#57534E] dark:text-[#B8B2A8] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>🌍 Google Genie 4 Lab</span>
          </button>
        </div>
      </section>

      {activeTab === 'math3d' ? (
        /* TAB 1: Side-by-side 2-Column 3D Workspace (Clean Left Canvas + Right Tabbed Inspector) */
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.45fr)_340px] lg:grid-cols-[minmax(0,1.5fr)_395px] gap-5 items-start">
          {/* Left Column: Large Interactive 3D Stage + Compact Formula Strip */}
          <div className="space-y-3 min-w-0">
            <Math3DViewerCanvas
              scene={currentScene}
              workspaceMode
              hideTheory
              extraToolbarAction={
                <div className="inline-flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSaveCurrentScene}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      isCurrentSaved || savedToast
                        ? 'border-emerald-400/80 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#22201D] text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400'
                    }`}
                    title="Lưu mô hình 3D vào kho riêng trên máy để mở lại sau"
                  >
                    {savedToast || isCurrentSaved ? (
                      <BookmarkCheck className="w-3 h-3" />
                    ) : (
                      <Bookmark className="w-3 h-3" />
                    )}
                    <span>{savedToast ? 'Đã lưu 3D' : isCurrentSaved ? 'Đã lưu' : 'Lưu hình 3D'}</span>
                  </button>
                  {onInsertSceneToTutor && (
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        onInsertSceneToTutor(currentScene);
                        setInsertedToast(true);
                        window.setTimeout(() => setInsertedToast(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 text-[11px] font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/70 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 whitespace-nowrap"
                    >
                      {insertedToast ? <Check className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                      <span>
                        {insertedToast
                          ? `Đã chèn vào ${companionName}`
                          : `Chèn thẻ 3D vào ${companionName}`}
                      </span>
                    </button>
                  )}
                </div>
              }
              onCaptureSnapshot={(dataUrl, sc) => {
                onCaptureSnapshotToTutor({
                  imageDataUrl: dataUrl,
                  title: sc.title,
                  summaryText: sc.prompt,
                });
              }}
            />

            {(currentScene.summary || (currentScene.keyFormulas && currentScene.keyFormulas.length > 0)) && (
              <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-2.5 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Giải thích hình học &amp; Công thức trọng tâm</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      setInspectorTab('metrics');
                    }}
                    className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Xem bảng tọa độ &amp; độ dài →
                  </button>
                </div>
                <div className="text-xs text-[#292524] dark:text-[#E5E0D8] space-y-2 leading-relaxed">
                  {currentScene.summary && <MarkdownRenderer content={currentScene.summary} compact />}
                  {currentScene.keyFormulas && currentScene.keyFormulas.length > 0 && (
                    <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] space-y-1.5">
                      {currentScene.keyFormulas.map((formula, idx) => (
                        <MarkdownRenderer key={idx} content={formula} compact />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Clean 3-Tab Solid High-Contrast Inspector Panel */}
          <aside className="space-y-3 min-w-0">
            {/* Compact Inspector Sub-Tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]">
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setInspectorTab('create');
                }}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                  inspectorTab === 'create'
                    ? 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm border border-[#E6E2DA] dark:border-[#2D2B28]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                Dựng &amp; Mẫu
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setInspectorTab('metrics');
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                  inspectorTab === 'metrics'
                    ? 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm border border-[#E6E2DA] dark:border-[#2D2B28]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                <Ruler className="w-3 h-3 shrink-0" />
                <span className="truncate">Tọa độ ({currentScene.points.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setInspectorTab('saved');
                }}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate ${
                  inspectorTab === 'saved'
                    ? 'bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm border border-[#E6E2DA] dark:border-[#2D2B28]'
                    : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                }`}
              >
                <History className="w-3 h-3 shrink-0" />
                <span className="truncate">Đã lưu ({savedScenes.length})</span>
              </button>
            </div>

            {inspectorTab === 'create' && (
              <>
                {/* Card 1: Gemini 4 Prompt + Khoanh vùng 3D */}
                <form
                  onSubmit={(e) => void handleGenerateMath3D(e)}
                  className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-3 shadow-[0_2px_10px_rgba(28,25,23,0.04)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                      Dựng hình từ đề Toán
                    </h3>
                    <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                      &lt;$0.01/hình · Ctrl+V
                    </span>
                  </div>

                  <textarea
                    rows={3}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Gõ đề bài Oxyz, hình chóp, thiết diện... hoặc bấm Khoanh vùng 3D / dán ảnh đề (Ctrl+V)"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] dark:placeholder:text-[#78716C] focus:outline-none focus:border-indigo-500 resize-y"
                  />

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={generating3D || (!prompt.trim() && !problemImage)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold disabled:opacity-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                    >
                      {generating3D ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Wand2 className="w-4 h-4" />
                      )}
                      <span>{generating3D ? 'Đang dựng mô hình 3D...' : 'Dựng hình 3D (Gemini 4)'}</span>
                    </button>
                    {sceneHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={handleUndoScene}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400 cursor-pointer"
                        title="Quay lại mô hình 3D trước đó"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Hoàn tác</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        onRequestRegionCaptureFor3D();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-[#FFFBEB] dark:bg-[#261E10] text-amber-950 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 text-xs font-semibold cursor-pointer"
                      title="Quay lại trang đang học và khoanh thẳng đề Toán dài"
                    >
                      <Scissors className="w-3.5 h-3.5 shrink-0" />
                      <span>Khoanh vùng 3D</span>
                    </button>

                    <input
                      ref={problemFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void attachProblemImageFile(f);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => problemFileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] text-xs font-medium cursor-pointer"
                      title="Tải ảnh đề bài Toán từ máy"
                    >
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      <span>Chọn ảnh đề</span>
                    </button>
                  </div>

                  {problemImage && (
                    <div className="px-3 py-2 rounded-xl border border-indigo-300 dark:border-indigo-700/70 bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={problemImage.previewUrl}
                          alt={problemImage.label}
                          className="w-11 h-9 rounded-lg object-cover border border-indigo-200 dark:border-indigo-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-indigo-950 dark:text-indigo-100 truncate inline-flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{problemImage.label}</span>
                          </p>
                          {problemImage.extractedText && (
                            <p className="text-[11px] text-indigo-900/80 dark:text-indigo-200/85 truncate">
                              {problemImage.extractedText}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            onRequestRegionCaptureFor3D();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white/80 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-[11px] font-semibold cursor-pointer"
                          title="Khoanh lại vùng đề khác"
                        >
                          <Scissors className="w-3 h-3" />
                          <span>Khoanh lại</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProblemImage(null)}
                          className="p-1 rounded text-indigo-800 dark:text-indigo-200 hover:bg-indigo-200/60 dark:hover:bg-indigo-800/50 cursor-pointer shrink-0"
                          aria-label="Gỡ ảnh đề bài"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  <label className="flex items-start gap-2 pt-0.5 text-xs text-[#57534E] dark:text-[#C7C2BA] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={refineMode}
                      onChange={(e) => setRefineMode(e.target.checked)}
                      className="mt-0.5 accent-indigo-600 rounded"
                    />
                    <span>Chỉnh sửa nối tiếp trên hình hiện tại (thêm nét đứt / thiết diện / điểm phụ)</span>
                  </label>

                  {math3dError && (
                    <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/45 text-xs text-rose-900 dark:text-rose-100">
                      {math3dError}
                    </div>
                  )}
                </form>

                {/* Card 2: 6 Presets */}
                <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-2.5 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                      6 Mẫu Toán 3D mở nhanh (0đ)
                    </h3>
                    <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">1 chạm</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-1.5">
                    {MATH_3D_PRESETS.map((preset) => {
                      const selected = currentScene.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            commitSceneUpdate(preset);
                            setPrompt(preset.prompt);
                            setMath3dError(null);
                          }}
                          className={`px-3 py-2 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-950 dark:bg-indigo-950/55 dark:text-indigo-100 dark:border-indigo-400'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400'
                          }`}
                        >
                          <span className="line-clamp-2 leading-snug">{preset.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {inspectorTab === 'metrics' && (
              <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-4 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                    Tọa độ Oxyz &amp; Độ dài tự tính
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyMarkdownMetrics()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                    >
                      {copiedFormulaToast ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedFormulaToast ? 'Đã chép' : 'Chép MD'}</span>
                    </button>
                    {onSaveSceneToNotes && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          onSaveSceneToNotes({
                            title: `3D · ${currentScene.title}`,
                            content: buildMath3DNoteMarkdown(currentScene),
                          });
                          setSavedNoteToast(true);
                          window.setTimeout(() => setSavedNoteToast(false), 2200);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-[11px] font-semibold cursor-pointer"
                      >
                        {savedNoteToast ? <Check className="w-3 h-3" /> : <NotebookPen className="w-3 h-3" />}
                        <span>{savedNoteToast ? 'Đã lưu Sổ tay' : 'Lưu Sổ tay'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Vertices Coordinates */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#57534E] dark:text-[#B8B2A8]">
                    Các đỉnh ({currentScene.points.length})
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                    {currentScene.points.map((pt) => (
                      <div
                        key={pt.id}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-between gap-1.5 text-[11px]"
                      >
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {pt.label}
                        </span>
                        <span className="font-mono text-[#57534E] dark:text-[#C7C2BA] tabular-nums">
                          ({pt.coords.map((v) => (Number.isInteger(v) ? v : Number(v.toFixed(2)))).join('; ')})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Segment Lengths & Midpoints */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#57534E] dark:text-[#B8B2A8]">
                    Độ dài đoạn thẳng &amp; Trung điểm ({segmentMetrics.length})
                  </p>
                  {segmentMetrics.length === 0 ? (
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Mô hình dạng mặt cong / điểm độc lập chưa có đoạn thẳng nối.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                      {segmentMetrics.map((sm) => (
                        <div
                          key={sm.id}
                          className="px-2.5 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                              {sm.label} {sm.dashed ? '· nét đứt' : ''}
                            </p>
                            <p className="text-[10px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                              M = {sm.midpoint}
                            </p>
                          </div>
                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                              {sm.lengthExact}
                            </p>
                            <p className="text-[10px] text-[#6B655E] dark:text-[#9B958C]">
                              ≈ {sm.lengthDecimal}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {inspectorTab === 'saved' && (
              <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-3 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                    Kho mô hình 3D đã lưu
                  </h3>
                  <button
                    type="button"
                    onClick={handleSaveCurrentScene}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-semibold cursor-pointer"
                  >
                    <Bookmark className="w-3 h-3" />
                    <span>Lưu hình hiện tại</span>
                  </button>
                </div>

                {savedScenes.length === 0 ? (
                  <div className="p-5 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center space-y-2">
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Chưa có mô hình 3D nào được lưu trên máy. Khi gặp hình chóp hay bài toán Oxyz hay, anh bấm <strong>Lưu hình 3D</strong> để mở lại nhanh sau này nhé.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                    {savedScenes.map((item) => {
                      const active = currentScene.id === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                            active
                              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              playSoftTap();
                              commitSceneUpdate(item.scene);
                              setPrompt(item.scene.prompt || '');
                              setMath3dError(null);
                            }}
                            className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                          >
                            <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2">
                              {item.title}
                            </p>
                            <p className="text-[10.5px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                              {item.scene.points.length} đỉnh · {item.scene.segments.length} đoạn ·{' '}
                              {new Date(item.savedAt).toLocaleDateString('vi-VN')}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSavedScene(item.id)}
                            className="p-1.5 rounded-lg text-[#8A837A] hover:text-rose-600 cursor-pointer shrink-0"
                            aria-label="Xóa mô hình 3D đã lưu"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </aside>
        </div>
      ) : (
        /* TAB 2: Side-by-side 2-Column Google Genie 4 World Lab */
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_350px] gap-5 items-start">
          {/* Left Column: Video / WebSocket Stage + WASD Controls */}
          <div className="space-y-3 min-w-0">
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#0F0E0D] flex items-center justify-center shadow-[0_2px_12px_rgba(28,25,23,0.08)]">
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
                <div className="text-center px-6 space-y-2.5 text-stone-200 max-w-md">
                  <Globe className="w-10 h-10 mx-auto text-indigo-400" />
                  <p className="text-sm font-medium text-white">
                    {genieStatus === 'connecting'
                      ? 'Đang kết nối WebRTC tới Google Genie 4 (v1beta)...'
                      : 'Sẵn sàng khởi chạy thế giới tương tác Google Genie 4'}
                  </p>
                  <p className="text-xs text-stone-400 leading-relaxed">
                    Sau khi kết nối, dùng phím W A S D hoặc các nút mũi tên bên dưới để di chuyển bên trong thế giới 3D.
                  </p>
                </div>
              )}

              {genieStatus === 'live' && (
                <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <span className="px-2.5 py-1 rounded-lg bg-black/75 text-emerald-300 text-xs font-mono">
                    LIVE {genieTransportMode.toUpperCase()} · {genieElapsed}s / {genieCapSeconds}s · ~${estCostUsd}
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
                      <span>Dừng &amp; Ngắt cước ngay</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {genieStatus === 'live' && (
              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleTapDirection('key_a')}
                    className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] cursor-pointer"
                    title="Trái (A)"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTapDirection('key_w')}
                    className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] cursor-pointer"
                    title="Tiến (W)"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTapDirection('key_s')}
                    className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] cursor-pointer"
                    title="Lùi (S)"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleTapDirection('key_d')}
                    className="p-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] cursor-pointer"
                    title="Phải (D)"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <form onSubmit={(e) => void handleSteerGenie(e)} className="flex-1 min-w-[220px] flex gap-1.5">
                  <input
                    type="text"
                    value={genieSteerText}
                    onChange={(e) => setGenieSteerText(e.target.value)}
                    placeholder="Điều hướng trực tiếp (vd: hiển thị mặt cắt ngang...)"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Right Column: Solid High-Contrast Genie 4 Setup & Presets */}
          <aside className="space-y-4 min-w-0">
            <div className="p-3.5 rounded-2xl border border-amber-300 dark:border-amber-700/80 bg-[#FFFBEB] dark:bg-[#261E10] text-xs text-[#78350F] dark:text-[#FDE68A] space-y-1.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Google Genie 4 (models/genie-4 · Paid Tier)
                  </p>
                  <p className="leading-relaxed">
                    Stream 24 fps + âm thanh 48 kHz với giá <strong>~$0.10/giây</strong>. Rời tab này sẽ tự động ngắt cước. Để học Toán hình học Oxyz gần như 0đ, anh dùng tab <strong>Hình Học 3D</strong> nhé.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-3 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                Kịch bản thế giới 3D Genie 4
              </h3>

              <textarea
                rows={3}
                value={geniePrompt}
                onChange={(e) => setGeniePrompt(e.target.value)}
                disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                placeholder="Mô tả không gian 3D anh muốn bước vào khám phá..."
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-indigo-500 disabled:opacity-60"
              />

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#B8B2A8]">
                  Tự ngắt an toàn:
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {([20, 30, 60, 90] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                      onClick={() => setGenieCapSeconds(sec)}
                      className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        genieCapSeconds === sec
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-100'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#57534E] dark:text-[#C7C2BA]'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-[#57534E] dark:text-[#C7C2BA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={genieAckCost}
                  onChange={(e) => setGenieAckCost(e.target.checked)}
                  disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                  className="mt-0.5 accent-indigo-600"
                />
                <span>Tôi hiểu Genie 4 tính phí Paid Tier (~$0.10/giây)</span>
              </label>

              {genieStatus !== 'live' && (
                <button
                  type="button"
                  disabled={!genieAckCost || !geniePrompt.trim() || genieStatus === 'connecting'}
                  onClick={() => void handleStartGenie4()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-45 cursor-pointer"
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
              )}

              {genieError && (
                <div className="p-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/45 text-xs text-rose-900 dark:text-rose-100 space-y-2">
                  <p>{genieError}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('math3d')}
                    className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-semibold cursor-pointer"
                  >
                    Chuyển sang Hình Học 3D (siêu rẻ)
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-2 shadow-[0_2px_10px_rgba(28,25,23,0.04)]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#B8B2A8]">
                Gợi ý thế giới Toán 3D
              </h3>
              <div className="space-y-1.5">
                {GENIE_WORLD_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={genieStatus === 'live' || genieStatus === 'connecting'}
                    onClick={() => {
                      playSoftTap();
                      setGeniePrompt(preset.prompt);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-left text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400 cursor-pointer disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
