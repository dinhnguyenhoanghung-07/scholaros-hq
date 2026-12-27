import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Check, Copy, Loader2, Play, RotateCcw, Sparkles, Terminal, X, ZoomIn } from 'lucide-react';
import { runCodeRemote } from '../services/aiClient';
import { CodeLanguage } from '../types';
import { LessonDiagram } from './LessonDiagram';
import { ImageLightboxModal } from './ImageStudioModals';

export interface MarkdownRendererProps {
  content: string;
  onToggleCheckbox?: (lineIndex: number) => void;
  onOpenWikiLink?: (targetTitle: string) => void;
  onExplainCode?: (code: string, language: string) => void;
  compact?: boolean;
  /** 'prose' renders inline `code` (e.g. TOEIC grammar formulas) in crisp Be Vietnam Pro highlight chips; 'auto' auto-detects Vietnamese diacritics */
  inlineCodeStyle?: 'auto' | 'prose';
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderKatexHtml(expr: string, displayMode: boolean): string {
  try {
    const html = katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
    if (!html || html.includes('katex-error')) {
      return `<code>${escapeHtmlText(expr.trim())}</code>`;
    }
    return html;
  } catch {
    return `<code>${escapeHtmlText(expr.trim())}</code>`;
  }
}

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeImageSrc(src: string): boolean {
  const clean = (src || '').trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
    return true;
  }
  return isSafeUrl(clean);
}

const VIETNAMESE_DIACRITIC_RE = /[\u00C0-\u024F\u1E00-\u1EFF]/;

function shouldRenderInlineAsProse(codeText: string, inlineCodeStyle: 'auto' | 'prose'): boolean {
  if (inlineCodeStyle === 'prose') {
    // Even inside TOEIC/reading lessons, keep explicit #Hex codes in monospace
    if (/^#[0-9a-fA-F]{3,8}$/.test(codeText.trim())) return false;
    return true;
  }
  return VIETNAMESE_DIACRITIC_RE.test(codeText);
}

function renderInline(
  text: string,
  onOpenWikiLink?: (targetTitle: string) => void,
  depth = 0,
  inlineCodeStyle: 'auto' | 'prose' = 'auto'
): React.ReactNode[] {
  if (!text) return [];
  const nodes: React.ReactNode[] = [];
  // Order matters: code spans first so $ or * inside code is never parsed as math/bold.
  // Matches: `code`, [[Wiki Link]], $$math$$, \(math\), $math$, **bold**, *italic*, [label](url)
  const tokenRegex =
    /(`[^`]+`|\[\[[^\]]+\]\]|\$\$[^$\n]+?\$\$|\\\((?:\\.|[^\\)])+?\\\)|(?<!\\)\$(?!\s)(?:\\\$|[^$\n])+?(?<!\s)(?<!\\)\$|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      const codeInner = token.slice(1, -1);
      const asProseChip = shouldRenderInlineAsProse(codeInner, inlineCodeStyle);
      nodes.push(
        <code
          key={`c-${keyIdx++}`}
          className={
            asProseChip
              ? 'px-1.5 py-0.5 text-[0.9em] font-sans font-medium tabular-nums rounded-md bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-800/45 text-[#1C1917] dark:text-[#F2EFE9]'
              : 'px-1.5 py-0.5 text-[0.86em] font-mono rounded bg-[#EAE6DE] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9]'
          }
        >
          {codeInner}
        </code>
      );
    } else if (token.startsWith('[[') && token.endsWith(']]')) {
      const target = token.slice(2, -2).trim();
      nodes.push(
        <button
          key={`wl-${keyIdx++}`}
          type="button"
          onClick={() => onOpenWikiLink?.(target)}
          className="inline text-left font-medium text-[#1C1917] dark:text-[#F2EFE9] underline decoration-dotted decoration-[#8A837A] underline-offset-4 hover:decoration-solid hover:decoration-[#1C1917] dark:hover:decoration-[#F2EFE9] transition-colors cursor-pointer"
          title={`Mở ghi chú liên kết: ${target}`}
        >
          {target}
        </button>
      );
    } else if (token.startsWith('$$') && token.endsWith('$$') && token.length > 4) {
      const expr = token.slice(2, -2);
      const html = renderKatexHtml(expr, false);
      nodes.push(
        <span
          key={`md-${keyIdx++}`}
          className="inline-block align-middle mx-0.5 text-[#1C1917] dark:text-[#F2EFE9]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith('\\(') && token.endsWith('\\)') && token.length > 4) {
      const expr = token.slice(2, -2);
      const html = renderKatexHtml(expr, false);
      nodes.push(
        <span
          key={`mp-${keyIdx++}`}
          className="inline-block align-baseline text-[#1C1917] dark:text-[#F2EFE9]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
      const expr = token.slice(1, -1);
      // Guard against currency patterns (e.g. "$45 x 2 = $90", "$8 · 5 days) | Express ($15", "$100 trở lên")
      // When rejected, emit literal '$' and rewind tokenRegex so bold/code spans inside are still parsed.
      const looksLikeCurrencyOrProse =
        !expr.includes('\\') &&
        (/^\d[\d.,]*(?:\/[a-zA-Z]+)?\s+[a-zA-ZÀ-ỹ]/.test(expr) ||
          /^\d[\d.,]*(?:\/[a-zA-Z]+)?\s*[·—–\-]\s*\S/.test(expr) ||
          /^\d[\d.,]*\)\s*[+|—–\-]/.test(expr) ||
          /^\d[\d.,]*\s*->\s*/.test(expr) ||
          /^\d[\d.,]*"/.test(expr) ||
          /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i.test(expr) ||
          expr.includes(' | '));
      if (looksLikeCurrencyOrProse) {
        nodes.push('$');
        lastIndex = match.index + 1;
        tokenRegex.lastIndex = match.index + 1;
        continue;
      }
      const html = renderKatexHtml(expr, false);
      nodes.push(
        <span
          key={`mi-${keyIdx++}`}
          className="inline-block align-baseline text-[#1C1917] dark:text-[#F2EFE9]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
          {depth < 2 ? renderInline(inner, onOpenWikiLink, depth + 1, inlineCodeStyle) : inner}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {depth < 2 ? renderInline(inner, onOpenWikiLink, depth + 1, inlineCodeStyle) : inner}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={`a-${keyIdx++}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#1C1917]/40 dark:decoration-[#F2EFE9]/40 underline-offset-4 hover:decoration-[#1C1917] dark:hover:decoration-[#F2EFE9] transition-colors"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export const InlineMathText: React.FC<{ text: string; className?: string }> = ({
  text,
  className,
}) => {
  return <span className={className}>{renderInline(text)}</span>;
};

function buildSandboxedJsRunner(code: string, runId: string): string {
  // Escape closing script tags so user code can never break out of <script>
  const safeCode = JSON.stringify(code).replace(/<\/script/gi, '<\\/script');
  const safeId = JSON.stringify(runId);
  return `<!doctype html>
<html>
<head><meta charset="utf-8" /></head>
<body>
<script>
(function() {
  var RUN_ID = ${safeId};
  function formatVal(v) {
    if (typeof v === 'string') return v;
    if (v instanceof Error) return v.name + ': ' + v.message;
    try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); }
  }
  function emit(kind, args) {
    var parts = [];
    for (var i = 0; i < args.length; i++) parts.push(formatVal(args[i]));
    parent.postMessage({ __scholarRunId: RUN_ID, kind: kind, text: parts.join(' ') }, '*');
  }
  console.log = function() { emit('log', arguments); };
  console.info = function() { emit('log', arguments); };
  console.warn = function() { emit('warn', arguments); };
  console.error = function() { emit('error', arguments); };
  window.onerror = function(msg) { emit('error', [String(msg)]); return true; };
  window.onunhandledrejection = function(e) { emit('error', ['UnhandledRejection:', e && e.reason ? e.reason : 'Unknown']); };
  try {
    var fn = new Function(${safeCode});
    var ret = fn();
    if (ret !== undefined) {
      emit('result', ['=> ' + formatVal(ret)]);
    }
    setTimeout(function() {
      parent.postMessage({ __scholarRunId: RUN_ID, kind: 'done', text: '' }, '*');
    }, 350);
  } catch (err) {
    emit('error', [err]);
    parent.postMessage({ __scholarRunId: RUN_ID, kind: 'done', text: '' }, '*');
  }
})();
</script>
</body>
</html>`;
}

interface LogLine {
  kind: 'log' | 'warn' | 'error' | 'result';
  text: string;
}

function CodeBlock({
  code,
  language,
  onExplainCode,
}: {
  code: string;
  language: string;
  onExplainCode?: (code: string, language: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [runCount, setRunCount] = useState(0);
  const [runOpen, setRunOpen] = useState(false);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [running, setRunning] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const runIdRef = useRef<string>('');

  const langNorm = (language || '').trim().toLowerCase();
  const isJsRunnable = langNorm === 'javascript' || langNorm === 'js';
  const isHtmlRunnable = langNorm === 'html';
  const isCppRunnable = langNorm === 'cpp' || langNorm === 'c++' || langNorm === 'cc';
  const isPythonRunnable = langNorm === 'python' || langNorm === 'py';
  const remoteLang: CodeLanguage | null = isCppRunnable
    ? 'cpp'
    : isPythonRunnable
      ? 'python'
      : null;
  const isRunnable = isJsRunnable || isHtmlRunnable || Boolean(remoteLang);

  useEffect(() => {
    if (!isJsRunnable || !runOpen) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const payload = event.data as { __scholarRunId?: string; kind?: string; text?: string } | null;
      if (!payload || payload.__scholarRunId !== runIdRef.current) return;
      if (payload.kind === 'done') {
        setRunning(false);
        return;
      }
      if (payload.kind === 'log' || payload.kind === 'warn' || payload.kind === 'error' || payload.kind === 'result') {
        setLogs((prev) => [...prev.slice(-49), { kind: payload.kind as LogLine['kind'], text: String(payload.text || '') }]);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isJsRunnable, runOpen]);

  const handleRun = async () => {
    if (remoteLang) {
      setLogs([]);
      setRunOpen(true);
      setRunning(true);
      try {
        const res = await runCodeRemote({ language: remoteLang, code });
        const nextLogs: LogLine[] = [];
        if (!res.compiled && res.compileError) {
          nextLogs.push({ kind: 'error', text: res.compileError });
        } else {
          if (res.stdout) nextLogs.push({ kind: 'log', text: res.stdout });
          if (res.stderr) nextLogs.push({ kind: 'error', text: res.stderr });
          nextLogs.push({
            kind: res.status === 'AC' ? 'result' : 'warn',
            text: `Trạng thái: ${res.status} · ${res.timeMs}ms`,
          });
        }
        setLogs(nextLogs);
      } catch (err) {
        setLogs([
          {
            kind: 'error',
            text: err instanceof Error ? err.message : 'Không chạy được mã nguồn lúc này.',
          },
        ]);
      } finally {
        setRunning(false);
      }
      return;
    }

    const nextId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    runIdRef.current = nextId;
    setLogs([]);
    setRunning(isJsRunnable);
    setRunOpen(true);
    setRunCount((c) => c + 1);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExplainWithEm = () => {
    if (onExplainCode) {
      onExplainCode(code, language);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('scholaros:explain-code', {
          detail: { code, language },
        })
      );
    }
  };

  return (
    <div className="my-4 min-w-0 max-w-full rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F4F1EB] dark:bg-[#1A1917] overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C]">
        <span className="font-mono">{language || 'text'}</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {isRunnable && (
            <button
              type="button"
              disabled={running}
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Chạy thử đoạn mã"
            >
              {running ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{running ? 'Đang chạy...' : 'Chạy thử'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExplainWithEm}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-medium hover:bg-amber-100/90 dark:hover:bg-amber-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Nhờ Em giải thích và review đoạn mã này"
            title="Mở Gia sư Em để giải thích & review đoạn code này"
          >
            <Sparkles className="w-3 h-3" />
            <span>Nhờ Em giải thích</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded hover:bg-[#E6E2DA]/70 dark:hover:bg-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Sao chép đoạn mã"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
          </button>
        </div>
      </div>

      <pre className="p-4 max-w-full overflow-x-auto text-[13px] leading-relaxed font-mono text-[#1C1917] dark:text-[#ECE8E1]">
        <code>{code}</code>
      </pre>

      {/* Sandboxed JS or Remote Compiler Output */}
      {runOpen && (isJsRunnable || Boolean(remoteLang)) && (
        <div className="border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312]">
          <div className="px-3.5 py-1.5 border-b border-[#EFECE6] dark:border-[#24221F] flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#9B958C]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Terminal className="w-3.5 h-3.5" />
              <span>
                {remoteLang === 'cpp'
                  ? 'Kết quả biên dịch C++ (GCC 17)'
                  : remoteLang === 'python'
                    ? 'Kết quả Python 3'
                    : 'Kết quả Console'}{' '}
                {running ? '· đang chạy...' : ''}
              </span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={running}
                onClick={() => void handleRun()}
                className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Chạy lại</span>
              </button>
              <button
                type="button"
                onClick={() => setRunOpen(false)}
                className="hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                aria-label="Đóng bảng kết quả"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isJsRunnable && (
            <iframe
              key={runCount}
              ref={iframeRef}
              sandbox="allow-scripts"
              srcDoc={buildSandboxedJsRunner(code, runIdRef.current)}
              title="Hộp cát thực thi JavaScript"
              className="hidden"
            />
          )}

          <div className="p-3.5 font-mono text-xs space-y-1 max-h-52 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-[#8A837A] italic">
                {running ? 'Đang biên dịch & thực thi đoạn mã...' : 'Đoạn mã đã chạy xong (không có output).'}
              </p>
            ) : (
              logs.map((line, idx) => (
                <div
                  key={idx}
                  className={`whitespace-pre-wrap break-words ${
                    line.kind === 'error'
                      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      : line.kind === 'warn'
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
                        : line.kind === 'result'
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : 'text-[#1C1917] dark:text-[#E5E0D8]'
                  }`}
                >
                  {line.text}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {runOpen && isHtmlRunnable && (
        <div className="border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#141312]">
          <div className="px-3.5 py-1.5 border-b border-[#EFECE6] dark:border-[#24221F] flex items-center justify-between text-[11px] text-[#6B655E] dark:text-[#9B958C]">
            <span className="font-medium">Xem trước HTML (hộp cát an toàn)</span>
            <button
              type="button"
              onClick={() => setRunOpen(false)}
              className="hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
              aria-label="Đóng xem trước HTML"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <iframe
            key={runCount}
            sandbox="allow-scripts"
            srcDoc={code}
            title="Xem trước HTML hộp cát"
            className="w-full h-44 bg-[#FFFFFF]"
          />
        </div>
      )}
    </div>
  );
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  onToggleCheckbox,
  onOpenWikiLink,
  onExplainCode,
  compact = false,
  inlineCodeStyle = 'auto',
}) => {
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    alt: string;
    caption?: string;
  } | null>(null);

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      const startKey = i;
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      if (lang.toLowerCase() === 'diagram') {
        const diagramType = codeLines.join('\n').trim();
        elements.push(
          <figure
            key={`diagram-${startKey}`}
            className="my-5 min-w-0 max-w-full overflow-hidden rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
          >
            <LessonDiagram type={diagramType} />
          </figure>
        );
        continue;
      }
      elements.push(
        <CodeBlock
          key={`code-${startKey}`}
          code={codeLines.join('\n')}
          language={lang}
          onExplainCode={onExplainCode}
        />
      );
      continue;
    }

    // Display Math Block: $$...$$ (single-line or multi-line)
    if (trimmed.startsWith('$$')) {
      const startKey = i;
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        const expr = trimmed.slice(2, -2).trim();
        elements.push(
          <div
            key={`math-blk-${startKey}`}
            className="my-3.5 px-3 py-2.5 rounded-lg border border-[#E6E2DA]/80 dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#181715]/80 overflow-x-auto text-center text-[#1C1917] dark:text-[#F2EFE9]"
            dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, true) }}
          />
        );
        i++;
        continue;
      } else {
        const mathLines: string[] = [];
        const restFirst = trimmed.slice(2).trim();
        if (restFirst) mathLines.push(restFirst);
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          const closingLine = lines[i].trim().slice(0, -2).trim();
          if (closingLine) mathLines.push(closingLine);
          i++;
        }
        elements.push(
          <div
            key={`math-blk-${startKey}`}
            className="my-3.5 px-3 py-2.5 rounded-lg border border-[#E6E2DA]/80 dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#181715]/80 overflow-x-auto text-center text-[#1C1917] dark:text-[#F2EFE9]"
            dangerouslySetInnerHTML={{ __html: renderKatexHtml(mathLines.join('\n'), true) }}
          />
        );
        continue;
      }
    }

    // Display Math Block: \[...\] (single-line or multi-line)
    if (trimmed.startsWith('\\[')) {
      const startKey = i;
      if (trimmed.length > 4 && trimmed.endsWith('\\]')) {
        const expr = trimmed.slice(2, -2).trim();
        elements.push(
          <div
            key={`math-brk-${startKey}`}
            className="my-3.5 px-3 py-2.5 rounded-lg border border-[#E6E2DA]/80 dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#181715]/80 overflow-x-auto text-center text-[#1C1917] dark:text-[#F2EFE9]"
            dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, true) }}
          />
        );
        i++;
        continue;
      } else {
        const mathLines: string[] = [];
        const restFirst = trimmed.slice(2).trim();
        if (restFirst) mathLines.push(restFirst);
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('\\]')) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          const closingLine = lines[i].trim().slice(0, -2).trim();
          if (closingLine) mathLines.push(closingLine);
          i++;
        }
        elements.push(
          <div
            key={`math-brk-${startKey}`}
            className="my-3.5 px-3 py-2.5 rounded-lg border border-[#E6E2DA]/80 dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#181715]/80 overflow-x-auto text-center text-[#1C1917] dark:text-[#F2EFE9]"
            dangerouslySetInnerHTML={{ __html: renderKatexHtml(mathLines.join('\n'), true) }}
          />
        );
        continue;
      }
    }

    // Standalone Markdown Image: ![alt](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch && isSafeImageSrc(imgMatch[2])) {
      const altText = imgMatch[1] || 'Ảnh minh họa học tập';
      const imgSrc = imgMatch[2].trim();
      elements.push(
        <figure
          key={`img-${i}`}
          className="my-4 overflow-hidden rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] group"
        >
          <div className="relative bg-[#FAF9F6] dark:bg-[#141312]">
            <img
              src={imgSrc}
              alt={altText}
              referrerPolicy="no-referrer"
              title="Nhấn để phóng to"
              onClick={() =>
                setLightboxImage({
                  src: imgSrc,
                  alt: altText,
                  caption: altText,
                })
              }
              className="w-full max-h-[420px] object-contain bg-[#FAF9F6] dark:bg-[#141312] cursor-zoom-in transition-transform duration-200 group-hover:scale-[1.005]"
            />
            <button
              type="button"
              onClick={() =>
                setLightboxImage({
                  src: imgSrc,
                  alt: altText,
                  caption: altText,
                })
              }
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black/85 text-white text-[11px] font-medium backdrop-blur-sm opacity-85 group-hover:opacity-100 transition-opacity cursor-pointer"
              title="Nhấn để phóng to"
            >
              <ZoomIn className="w-3 h-3" />
              <span>Phóng to</span>
            </button>
          </div>
          {altText && (
            <figcaption className="px-3.5 py-2 text-xs text-[#6B655E] dark:text-[#9B958C] border-t border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between gap-2">
              <span className="truncate">{altText}</span>
              <span className="text-[11px] text-[#8A837A] whitespace-nowrap shrink-0">
                Nhấn vào ảnh để phóng to
              </span>
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Headings (h1 - h6, including #### h4 used in Hỏi Em responses)
    const hMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const headingText = hMatch[2];
      if (level === 1) {
        elements.push(
          <h1
            key={`h1-${i}`}
            className={`${compact ? 'text-lg mt-4 mb-2' : 'text-2xl mt-2 mb-4'} font-editorial font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9]`}
          >
            {renderInline(headingText, onOpenWikiLink, 0, inlineCodeStyle)}
          </h1>
        );
      } else if (level === 2) {
        elements.push(
          <h2
            key={`h2-${i}`}
            className={`${compact ? 'text-base mt-3 mb-1.5' : 'text-lg mt-6 mb-2.5'} font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] pb-1.5 border-b border-[#E6E2DA] dark:border-[#2D2B28]`}
          >
            {renderInline(headingText, onOpenWikiLink, 0, inlineCodeStyle)}
          </h2>
        );
      } else if (level === 3) {
        elements.push(
          <h3
            key={`h3-${i}`}
            className={`${compact ? 'text-[14px] mt-3 mb-1' : 'text-[15px] mt-4 mb-1.5'} font-semibold text-[#1C1917] dark:text-[#F2EFE9]`}
          >
            {renderInline(headingText, onOpenWikiLink, 0, inlineCodeStyle)}
          </h3>
        );
      } else if (level === 4) {
        elements.push(
          <h4
            key={`h4-${i}`}
            className={`${compact ? 'text-[13px] mt-2.5 mb-1' : 'text-sm mt-3.5 mb-1'} font-semibold tracking-tight text-[#292524] dark:text-[#ECE8E1]`}
          >
            {renderInline(headingText, onOpenWikiLink, 0, inlineCodeStyle)}
          </h4>
        );
      } else {
        elements.push(
          <h5
            key={`h5-${i}`}
            className="text-xs font-semibold uppercase tracking-wide mt-3 mb-1 text-[#6B655E] dark:text-[#9B958C]"
          >
            {renderInline(headingText, onOpenWikiLink, 0, inlineCodeStyle)}
          </h5>
        );
      }
      i++;
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const parseRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split(/(?<!\\)\|/)
          .map((cell) => cell.replace(/\\\|/g, '|').trim());

      const headers = parseRow(line);
      const tableStart = i;
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }

      elements.push(
        <div
          key={`tbl-${tableStart}`}
          className="my-4 overflow-x-auto rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28]"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F3F1EC] dark:bg-[#1E1D1B] border-b border-[#E6E2DA] dark:border-[#2D2B28]">
                {headers.map((h, idx) => (
                  <th
                    key={idx}
                    className="px-3.5 py-2.5 font-semibold text-xs text-[#6B655E] dark:text-[#9B958C]"
                  >
                    {renderInline(h, onOpenWikiLink, 0, inlineCodeStyle)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DA] dark:divide-[#2D2B28]">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#F3F1EC]/50 dark:hover:bg-[#1E1D1B]/60 transition-colors">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5 text-[#1C1917] dark:text-[#E5E0D8] align-top">
                      {renderInline(row[cIdx] || '', onOpenWikiLink, 0, inlineCodeStyle)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      const startKey = i;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={`bq-${startKey}`}
          className="my-4 px-4 py-3 rounded-lg bg-[#F3F1EC] dark:bg-[#1E1D1B] border border-[#E6E2DA] dark:border-[#2D2B28] text-sm leading-relaxed text-[#44403C] dark:text-[#D6D1C8] italic"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
              {renderInline(ql, onOpenWikiLink, 0, inlineCodeStyle)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Interactive Task List
    if (/^[-*]\s+\[([ xX])\]\s+/.test(trimmed)) {
      const taskItems: Array<{ checked: boolean; text: string; lineIdx: number }> = [];
      const startKey = i;
      while (i < lines.length && /^[-*]\s+\[([ xX])\]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
        if (m) {
          taskItems.push({
            checked: m[1].toLowerCase() === 'x',
            text: m[2],
            lineIdx: i,
          });
        }
        i++;
      }

      elements.push(
        <ul key={`chk-${startKey}`} className="my-3 space-y-2">
          {taskItems.map((item) => (
            <li key={item.lineIdx} className="flex items-start gap-2.5 text-sm leading-relaxed">
              <button
                type="button"
                onClick={() => onToggleCheckbox?.(item.lineIdx)}
                disabled={!onToggleCheckbox}
                className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  item.checked
                    ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                    : 'border-[#A8A29E] dark:border-[#57534E] hover:border-[#1C1917] dark:hover:border-[#F2EFE9]'
                } ${onToggleCheckbox ? 'cursor-pointer' : 'cursor-default'}`}
                aria-label={item.checked ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
              >
                {item.checked && <Check className="w-3 h-3 stroke-[2.5]" />}
              </button>
              <span
                className={
                  item.checked
                    ? 'line-through text-[#8A837A] dark:text-[#78716C]'
                    : 'text-[#1C1917] dark:text-[#E5E0D8]'
                }
              >
                {renderInline(item.text, onOpenWikiLink, 0, inlineCodeStyle)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startKey = i;
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim()) && !/^[-*]\s+\[([ xX])\]/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={`ul-${startKey}`} className="my-3 pl-5 list-disc space-y-1.5 text-sm leading-relaxed text-[#292524] dark:text-[#E5E0D8]">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it, onOpenWikiLink, 0, inlineCodeStyle)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      const startKey = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${startKey}`} className="my-3 pl-5 list-decimal space-y-1.5 text-sm leading-relaxed text-[#292524] dark:text-[#E5E0D8]">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it, onOpenWikiLink, 0, inlineCodeStyle)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="my-5 border-[#E6E2DA] dark:border-[#2D2B28]" />);
      i++;
      continue;
    }

    // Regular paragraph
    elements.push(
      <p key={`p-${i}`} className={`${compact ? 'my-2 text-sm' : 'my-3 text-[15px]'} leading-relaxed text-[#292524] dark:text-[#E5E0D8]`}>
        {renderInline(line, onOpenWikiLink, 0, inlineCodeStyle)}
      </p>
    );
    i++;
  }

  return (
    <div className="min-w-0 max-w-full break-words">
      {elements}
      <ImageLightboxModal
        open={Boolean(lightboxImage)}
        src={lightboxImage?.src || ''}
        alt={lightboxImage?.alt}
        caption={lightboxImage?.caption}
        titleHint={lightboxImage?.alt}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
