import React, { Suspense, useEffect, useState } from 'react';

export function sanitizePlainText(text: string): string {
  return String(text ?? '').replace(/\r\n/g, '\n');
}

export interface InlineToken {
  kind: 'text' | 'code' | 'bold' | 'italic' | 'math' | 'link';
  value: string;
  href?: string;
  proseChip?: boolean;
}

const VIETNAMESE_DIACRITIC_RE = /[\u00C0-\u024F\u1E00-\u1EFF]/;

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function shouldRenderCodeAsProseChip(codeText: string, inlineCodeStyle: 'auto' | 'prose'): boolean {
  if (inlineCodeStyle === 'prose') {
    if (/^#[0-9a-fA-F]{3,8}$/.test(codeText.trim())) return false;
    return true;
  }
  return VIETNAMESE_DIACRITIC_RE.test(codeText);
}

const INLINE_TOKEN_RE =
  /(`[^`]+`|\[\[[^\]]+\]\]|\$\$[^$\n]+?\$\$|\\\((?:\\.|[^\\)])+?\\\)|(?<!\\)\$(?!\s)(?:\\\$|[^$\n])+?(?<!\s)(?<!\\)\$|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;

export function hasInlineMath(text: string): boolean {
  if (!text) return false;
  return tokenizeInlineRichText(text).some((tok) => tok.kind === 'math');
}

export function tokenizeInlineRichText(
  text: string,
  inlineCodeStyle: 'auto' | 'prose' = 'auto'
): InlineToken[] {
  if (!text) return [];
  const tokens: InlineToken[] = [];
  const re = new RegExp(INLINE_TOKEN_RE.source, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('`') && raw.endsWith('`') && raw.length >= 2) {
      const inner = raw.slice(1, -1);
      tokens.push({
        kind: 'code',
        value: inner,
        proseChip: shouldRenderCodeAsProseChip(inner, inlineCodeStyle),
      });
    } else if (raw.startsWith('[[') && raw.endsWith(']]') && raw.length > 4) {
      tokens.push({ kind: 'bold', value: raw.slice(2, -2).trim() });
    } else if (raw.startsWith('$$') && raw.endsWith('$$') && raw.length > 4) {
      tokens.push({ kind: 'math', value: raw.slice(2, -2).trim() });
    } else if (raw.startsWith('\\(') && raw.endsWith('\\)') && raw.length > 4) {
      tokens.push({ kind: 'math', value: raw.slice(2, -2).trim() });
    } else if (raw.startsWith('$') && raw.endsWith('$') && raw.length > 2) {
      tokens.push({ kind: 'math', value: raw.slice(1, -1).trim() });
    } else if (raw.startsWith('**') && raw.endsWith('**') && raw.length > 4) {
      tokens.push({ kind: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      tokens.push({ kind: 'italic', value: raw.slice(1, -1) });
    } else if (raw.startsWith('[')) {
      const m = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m && isSafeHttpUrl(m[2])) {
        tokens.push({ kind: 'link', value: m[1], href: m[2].trim() });
      } else {
        tokens.push({ kind: 'text', value: raw });
      }
    } else {
      tokens.push({ kind: 'text', value: raw });
    }
    lastIndex = re.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', value: text.slice(lastIndex) });
  }
  return tokens;
}

type KatexRenderFn = (expr: string, options: Record<string, unknown>) => string;
let cachedKatexRender: KatexRenderFn | null = null;
let katexLoadPromise: Promise<KatexRenderFn | null> | null = null;

function ensureKatexLoaded(): Promise<KatexRenderFn | null> {
  if (cachedKatexRender) return Promise.resolve(cachedKatexRender);
  if (katexLoadPromise) return katexLoadPromise;
  katexLoadPromise = import('katex')
    .then((mod) => {
      void import('katex/dist/katex.min.css');
      const fn = (mod.default?.renderToString ||
        (mod as unknown as { renderToString?: KatexRenderFn }).renderToString) as
        | KatexRenderFn
        | undefined;
      if (typeof fn === 'function') {
        cachedKatexRender = fn;
        return fn;
      }
      return null;
    })
    .catch(() => null);
  return katexLoadPromise;
}

export function safeRenderInlineMathHtml(expr: string, renderFn: KatexRenderFn | null): string | null {
  if (!renderFn) return null;
  try {
    const html = renderFn(expr.trim(), {
      displayMode: false,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
    if (!html || html.includes('katex-error')) {
      return null;
    }
    return html;
  } catch {
    return null;
  }
}

export const PlainText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  return <span className={className}>{sanitizePlainText(text)}</span>;
};

export const InlineRichText: React.FC<{
  text: string;
  className?: string;
  inlineCodeStyle?: 'auto' | 'prose';
}> = ({ text, className, inlineCodeStyle = 'auto' }) => {
  const needsMath = hasInlineMath(text);
  const [katexRender, setKatexRender] = useState<KatexRenderFn | null>(() => cachedKatexRender);

  useEffect(() => {
    if (!needsMath || katexRender) return;
    let active = true;
    void ensureKatexLoaded().then((fn) => {
      if (active && fn) setKatexRender(() => fn);
    });
    return () => {
      active = false;
    };
  }, [needsMath, katexRender]);

  const tokens = tokenizeInlineRichText(text, inlineCodeStyle);

  return (
    <span className={className}>
      {tokens.map((tok, idx) => {
        if (tok.kind === 'text') {
          return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
        }
        if (tok.kind === 'code') {
          return (
            <code
              key={idx}
              className={
                tok.proseChip
                  ? 'px-1.5 py-0.5 text-[0.9em] font-sans font-medium tabular-nums rounded-md bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/70 dark:border-amber-800/45 text-[#1C1917] dark:text-[#F2EFE9]'
                  : 'px-1.5 py-0.5 text-[0.86em] font-mono rounded bg-[#EAE6DE] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9]'
              }
            >
              {tok.value}
            </code>
          );
        }
        if (tok.kind === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              {tok.value}
            </strong>
          );
        }
        if (tok.kind === 'italic') {
          return (
            <em key={idx} className="italic">
              {tok.value}
            </em>
          );
        }
        if (tok.kind === 'link' && tok.href) {
          return (
            <a
              key={idx}
              href={tok.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#1C1917]/40 dark:decoration-[#F2EFE9]/40 underline-offset-4 hover:decoration-[#1C1917] dark:hover:decoration-[#F2EFE9] transition-colors"
            >
              {tok.value}
            </a>
          );
        }
        if (tok.kind === 'math') {
          const html = safeRenderInlineMathHtml(tok.value, katexRender);
          if (html) {
            return (
              <span
                key={idx}
                className="inline-block align-middle mx-0.5 text-[#1C1917] dark:text-[#F2EFE9]"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          }
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 text-[0.86em] font-mono rounded bg-[#EAE6DE] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9]"
            >
              {tok.value}
            </code>
          );
        }
        return null;
      })}
    </span>
  );
};

const LazyMarkdownRenderer = React.lazy(() =>
  import('./MarkdownRenderer').then((m) => ({ default: m.MarkdownRenderer }))
);

export interface BlockRichTextProps {
  content: string;
  onToggleCheckbox?: (lineIndex: number) => void;
  onOpenWikiLink?: (targetTitle: string) => void;
  onExplainCode?: (code: string, language: string) => void;
  compact?: boolean;
  inlineCodeStyle?: 'auto' | 'prose';
}

export const BlockRichText: React.FC<BlockRichTextProps> = (props) => {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 max-w-full break-words text-sm leading-relaxed text-[#292524] dark:text-[#E5E0D8] whitespace-pre-wrap">
          {sanitizePlainText(props.content)}
        </div>
      }
    >
      <LazyMarkdownRenderer {...props} />
    </Suspense>
  );
};
