import React, { useMemo, useRef, useState } from 'react';

export interface CppCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onRunShortcut?: () => void;
  onTypingKey?: () => void;
  readOnly?: boolean;
  minHeightClass?: string;
  maxHeightClass?: string;
  ariaLabel?: string;
}

type CppTokenKind =
  | 'comment'
  | 'preprocessor'
  | 'string'
  | 'keyword'
  | 'type'
  | 'number'
  | 'function'
  | 'plain';

interface CppToken {
  kind: CppTokenKind;
  text: string;
}

const CPP_KEYWORDS = new Set([
  'alignas',
  'alignof',
  'and',
  'and_eq',
  'asm',
  'auto',
  'bitand',
  'bitor',
  'break',
  'case',
  'catch',
  'class',
  'compl',
  'const',
  'constexpr',
  'const_cast',
  'continue',
  'decltype',
  'default',
  'delete',
  'do',
  'dynamic_cast',
  'else',
  'enum',
  'explicit',
  'export',
  'extern',
  'false',
  'for',
  'friend',
  'goto',
  'if',
  'inline',
  'mutable',
  'namespace',
  'new',
  'noexcept',
  'not',
  'not_eq',
  'nullptr',
  'operator',
  'or',
  'or_eq',
  'private',
  'protected',
  'public',
  'register',
  'reinterpret_cast',
  'return',
  'sizeof',
  'static',
  'static_assert',
  'static_cast',
  'struct',
  'switch',
  'template',
  'this',
  'throw',
  'true',
  'try',
  'typedef',
  'typeid',
  'typename',
  'union',
  'using',
  'virtual',
  'volatile',
  'while',
  'xor',
  'xor_eq',
]);

const CPP_TYPES = new Set([
  'bool',
  'char',
  'char16_t',
  'char32_t',
  'double',
  'float',
  'int',
  'long',
  'short',
  'signed',
  'unsigned',
  'void',
  'wchar_t',
  'size_t',
  'int64_t',
  'uint64_t',
  'int32_t',
  'uint32_t',
  'll',
  'ull',
  'ld',
  'pii',
  'pll',
  'string',
  'vector',
  'array',
  'deque',
  'list',
  'set',
  'multiset',
  'unordered_set',
  'map',
  'multimap',
  'unordered_map',
  'pair',
  'tuple',
  'stack',
  'queue',
  'priority_queue',
  'bitset',
  'istream',
  'ostream',
  'stringstream',
  'std',
  'cin',
  'cout',
  'cerr',
  'endl',
]);

const AUTO_CLOSE_PAIRS: Record<string, string> = {
  '(': ')',
  '{': '}',
  '[': ']',
  '"': '"',
  "'": "'",
};

const CLOSING_CHARS = new Set([')', '}', ']', '"', "'"]);

function isIdentStart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 95
  );
}

function isIdentPart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return isIdentStart(ch) || (code >= 48 && code <= 57);
}

function isDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 57;
}

/**
 * Lightweight, zero-dependency C++17 tokenizer preserving exact character lengths
 * across lines (including multi-line block comments) so overlay alignment never drifts.
 */
export function tokenizeCppLines(code: string): CppToken[][] {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const result: CppToken[][] = [];
  let inBlockComment = false;

  for (const line of rawLines) {
    const tokens: CppToken[] = [];
    const n = line.length;
    let i = 0;

    const pushToken = (kind: CppTokenKind, text: string) => {
      if (!text) return;
      const prev = tokens[tokens.length - 1];
      if (prev && prev.kind === kind) {
        prev.text += text;
      } else {
        tokens.push({ kind, text });
      }
    };

    if (inBlockComment) {
      const endIdx = line.indexOf('*/');
      if (endIdx === -1) {
        pushToken('comment', line);
        result.push(tokens);
        continue;
      }
      pushToken('comment', line.slice(0, endIdx + 2));
      i = endIdx + 2;
      inBlockComment = false;
    }

    // Check preprocessor directive at start of line (leading whitespace + #)
    if (i === 0) {
      let ws = 0;
      while (ws < n && (line[ws] === ' ' || line[ws] === '\t')) ws++;
      if (ws < n && line[ws] === '#') {
        if (ws > 0) pushToken('plain', line.slice(0, ws));
        // Scan directive keyword + header/rest, stopping at comments
        let j = ws + 1;
        while (j < n && isIdentPart(line[j])) j++;
        pushToken('preprocessor', line.slice(ws, j));
        i = j;
        // Highlight <header> or "header" after #include
        const directive = line.slice(ws, j);
        if (directive === '#include') {
          let k = i;
          while (k < n && (line[k] === ' ' || line[k] === '\t')) k++;
          if (k > i) {
            pushToken('plain', line.slice(i, k));
            i = k;
          }
          if (i < n && line[i] === '<') {
            const close = line.indexOf('>', i + 1);
            if (close !== -1) {
              pushToken('string', line.slice(i, close + 1));
              i = close + 1;
            }
          }
        }
      }
    }

    while (i < n) {
      const ch = line[i];
      const next = i + 1 < n ? line[i + 1] : '';

      // Single-line comment
      if (ch === '/' && next === '/') {
        pushToken('comment', line.slice(i));
        i = n;
        break;
      }

      // Multi-line block comment start
      if (ch === '/' && next === '*') {
        const closeIdx = line.indexOf('*/', i + 2);
        if (closeIdx === -1) {
          pushToken('comment', line.slice(i));
          inBlockComment = true;
          i = n;
          break;
        }
        pushToken('comment', line.slice(i, closeIdx + 2));
        i = closeIdx + 2;
        continue;
      }

      // String or char literal
      if (ch === '"' || ch === "'") {
        const quote = ch;
        let j = i + 1;
        while (j < n) {
          if (line[j] === '\\' && j + 1 < n) {
            j += 2;
            continue;
          }
          if (line[j] === quote) {
            j++;
            break;
          }
          j++;
        }
        pushToken('string', line.slice(i, j));
        i = j;
        continue;
      }

      // Numeric literal (hex, binary, float, suffixes like LL, ULL, e9)
      if (isDigit(ch) || (ch === '.' && isDigit(next))) {
        let j = i + 1;
        while (
          j < n &&
          (isIdentPart(line[j]) ||
            line[j] === '.' ||
            line[j] === "'" ||
            ((line[j] === '+' || line[j] === '-') &&
              (line[j - 1] === 'e' || line[j - 1] === 'E')))
        ) {
          j++;
        }
        pushToken('number', line.slice(i, j));
        i = j;
        continue;
      }

      // Identifiers, keywords, types, function calls
      if (isIdentStart(ch)) {
        let j = i + 1;
        while (j < n && isIdentPart(line[j])) j++;
        const word = line.slice(i, j);
        if (CPP_KEYWORDS.has(word)) {
          pushToken('keyword', word);
        } else if (CPP_TYPES.has(word)) {
          pushToken('type', word);
        } else {
          // Peek for function call parenthesis
          let k = j;
          while (k < n && line[k] === ' ') k++;
          if (k < n && line[k] === '(') {
            pushToken('function', word);
          } else {
            pushToken('plain', word);
          }
        }
        i = j;
        continue;
      }

      pushToken('plain', ch);
      i++;
    }

    result.push(tokens);
  }

  return result;
}

function tokenColorClass(kind: CppTokenKind): string {
  switch (kind) {
    case 'comment':
      return 'text-[#78716C] dark:text-[#8E887E] italic';
    case 'preprocessor':
      return 'text-[#B45309] dark:text-[#FBBF24] font-medium';
    case 'string':
      return 'text-[#047857] dark:text-[#6EE7B7]';
    case 'keyword':
      return 'text-[#7E22CE] dark:text-[#C4B5FD] font-semibold';
    case 'type':
      return 'text-[#0F766E] dark:text-[#5EEAD4]';
    case 'number':
      return 'text-[#1D4ED8] dark:text-[#7DD3FC]';
    case 'function':
      return 'text-[#4338CA] dark:text-[#A5B4FC]';
    default:
      return 'text-[#1C1917] dark:text-[#F2EFE9]';
  }
}

export const CppCodeHighlightPreview: React.FC<{
  code: string;
  className?: string;
}> = ({ code, className = '' }) => {
  const tokenizedLines = useMemo(() => tokenizeCppLines(code), [code]);
  return (
    <pre
      className={`font-mono text-xs leading-5 overflow-x-auto whitespace-pre tracking-normal ${className}`}
      style={{ tabSize: 4 }}
    >
      {tokenizedLines.map((tokens, lineIdx) => (
        <div key={lineIdx} className="min-h-[20px]">
          {tokens.length === 0
            ? '\n'
            : tokens.map((tok, tIdx) => (
                <span key={tIdx} className={tokenColorClass(tok.kind)}>
                  {tok.text}
                </span>
              ))}
        </div>
      ))}
    </pre>
  );
};

export const CppCodeEditor: React.FC<CppCodeEditorProps> = ({
  value,
  onChange,
  onRunShortcut,
  onTypingKey,
  readOnly = false,
  minHeightClass = 'min-h-[320px]',
  maxHeightClass = 'max-h-[460px]',
  ariaLabel = 'Trình soạn thảo mã nguồn C++17',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({
    line: 1,
    col: 1,
  });

  const tokenizedLines = useMemo(() => tokenizeCppLines(value), [value]);
  const lineCount = Math.max(14, tokenizedLines.length);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursorMeta = (target: HTMLTextAreaElement) => {
    const pos = target.selectionStart ?? 0;
    const before = target.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorPos({
      line: lines.length,
      col: (lines[lines.length - 1]?.length ?? 0) + 1,
    });
  };

  const applyEdit = (nextVal: string, nextStart: number, nextEnd: number = nextStart) => {
    onChange(nextVal);
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.selectionStart = nextStart;
      ta.selectionEnd = nextEnd;
      updateCursorMeta(ta);
      syncScroll();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter / Cmd+Enter -> Run & Judge immediately
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut?.();
      return;
    }

    if (readOnly) return;

    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Tab') {
        onTypingKey?.();
      }
    }

    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    // Tab / Shift+Tab (4 spaces)
    if (e.key === 'Tab') {
      e.preventDefault();
      if (start === end && !e.shiftKey) {
        const next = value.slice(0, start) + '    ' + value.slice(end);
        applyEdit(next, start + 4);
        return;
      }

      // Multi-line or Shift+Tab indent/unindent
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const lineEndIdx = value.indexOf('\n', end);
      const blockEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
      const block = value.slice(lineStart, blockEnd);
      const lines = block.split('\n');

      if (e.shiftKey) {
        let removedTotal = 0;
        let removedFirst = 0;
        const nextLines = lines.map((ln, idx) => {
          const match = /^ {1,4}/.exec(ln);
          const count = match ? match[0].length : ln.startsWith('\t') ? 1 : 0;
          if (idx === 0) removedFirst = count;
          removedTotal += count;
          return ln.slice(count);
        });
        const next = value.slice(0, lineStart) + nextLines.join('\n') + value.slice(blockEnd);
        const nextStart = Math.max(lineStart, start - removedFirst);
        const nextEnd = Math.max(nextStart, end - removedTotal);
        applyEdit(next, nextStart, nextEnd);
      } else {
        const nextLines = lines.map((ln) => '    ' + ln);
        const next = value.slice(0, lineStart) + nextLines.join('\n') + value.slice(blockEnd);
        applyEdit(next, start + 4, end + lines.length * 4);
      }
      return;
    }

    // Enter -> Auto-indent matching current line & extra indent after '{'
    if (e.key === 'Enter') {
      e.preventDefault();
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLineBefore = value.slice(lineStart, start);
      const indentMatch = /^[ \t]*/.exec(currentLineBefore);
      const baseIndent = indentMatch ? indentMatch[0] : '';
      const trimmedBefore = currentLineBefore.trimEnd();
      const charBefore = trimmedBefore.slice(-1);
      const charAfter = value[end] || '';

      if (charBefore === '{' && charAfter === '}') {
        const innerIndent = baseIndent + '    ';
        const insert = `\n${innerIndent}\n${baseIndent}`;
        const next = value.slice(0, start) + insert + value.slice(end);
        applyEdit(next, start + 1 + innerIndent.length);
        return;
      }

      const extraIndent = charBefore === '{' ? '    ' : '';
      const insert = `\n${baseIndent}${extraIndent}`;
      const next = value.slice(0, start) + insert + value.slice(end);
      applyEdit(next, start + insert.length);
      return;
    }

    // Backspace between empty auto-closed pair
    if (e.key === 'Backspace' && start === end && start > 0) {
      const prevCh = value[start - 1];
      const nextCh = value[start];
      if (AUTO_CLOSE_PAIRS[prevCh] && AUTO_CLOSE_PAIRS[prevCh] === nextCh) {
        e.preventDefault();
        const next = value.slice(0, start - 1) + value.slice(start + 1);
        applyEdit(next, start - 1);
        return;
      }
    }

    // Skip-over closing bracket/quote if already right at caret
    if (!e.ctrlKey && !e.metaKey && !e.altKey && start === end && CLOSING_CHARS.has(e.key)) {
      if (value[start] === e.key) {
        // For quotes, only skip if it's not escaped
        if ((e.key !== '"' && e.key !== "'") || value[start - 1] !== '\\') {
          e.preventDefault();
          applyEdit(value, start + 1);
          return;
        }
      }
    }

    // Auto-close brackets and quotes
    if (!e.ctrlKey && !e.metaKey && !e.altKey && AUTO_CLOSE_PAIRS[e.key]) {
      const closeCh = AUTO_CLOSE_PAIRS[e.key];
      if (start !== end) {
        // Wrap selection
        e.preventDefault();
        const selected = value.slice(start, end);
        const next = value.slice(0, start) + e.key + selected + closeCh + value.slice(end);
        applyEdit(next, start + 1, end + 1);
        return;
      }

      const nextCh = value[start] || '';
      const prevCh = start > 0 ? value[start - 1] : '';
      const safeRight =
        nextCh === '' ||
        nextCh === ' ' ||
        nextCh === '\n' ||
        nextCh === '\t' ||
        nextCh === ')' ||
        nextCh === ']' ||
        nextCh === '}' ||
        nextCh === ';' ||
        nextCh === ',';
      const isQuote = e.key === '"' || e.key === "'";
      const safeLeftForQuote = !isQuote || (!isIdentPart(prevCh) && prevCh !== '\\');

      if (safeRight && safeLeftForQuote) {
        e.preventDefault();
        const next = value.slice(0, start) + e.key + closeCh + value.slice(end);
        applyEdit(next, start + 1);
      }
    }
  };

  return (
    <div className="bg-[#FAF9F6] dark:bg-[#141312]">
      <div className={`relative flex ${minHeightClass} ${maxHeightClass} overflow-hidden`}>
        {/* Synchronized Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="select-none py-3 px-2.5 text-right font-mono text-[12px] leading-6 text-[#8A837A] dark:text-[#6B655E] bg-[#F3F0E9] dark:bg-[#1A1917] border-r border-[#E6E2DA] dark:border-[#282623] shrink-0 tabular-nums overflow-hidden w-11"
        >
          {Array.from({ length: lineCount }, (_, idx) => {
            const ln = idx + 1;
            const isActiveLine = ln === cursorPos.line;
            return (
              <div
                key={ln}
                className={
                  isActiveLine
                    ? 'text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                    : undefined
                }
              >
                {ln}
              </div>
            );
          })}
        </div>

        {/* Layered Syntax Highlight Underlay + Transparent Textarea */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 p-3 font-mono text-[13px] leading-6 tracking-normal whitespace-pre overflow-hidden select-none"
            style={{ tabSize: 4, letterSpacing: 0 }}
          >
            {tokenizedLines.map((tokens, lineIdx) => {
              const isActiveLine = lineIdx + 1 === cursorPos.line;
              return (
                <div
                  key={lineIdx}
                  className={`min-h-[24px] ${
                    isActiveLine
                      ? 'bg-[#EFECE4]/65 dark:bg-[#23211E]/75 -mx-3 px-3'
                      : ''
                  }`}
                >
                  {tokens.length === 0
                    ? '\u00A0'
                    : tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={tokenColorClass(tok.kind)}>
                          {tok.text}
                        </span>
                      ))}
                </div>
              );
            })}
            {/* Trailing spacer so bottom lines never clip on horizontal scrollbar */}
            <div className="h-6" />
          </pre>

          <textarea
            ref={textareaRef}
            value={value}
            readOnly={readOnly}
            onChange={(e) => {
              onChange(e.target.value);
              updateCursorMeta(e.target);
            }}
            onKeyDown={handleKeyDown}
            onScroll={syncScroll}
            onClick={(e) => updateCursorMeta(e.currentTarget)}
            onKeyUp={(e) => updateCursorMeta(e.currentTarget)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            aria-label={ariaLabel}
            className="relative z-10 block w-full h-full min-h-[320px] p-3 font-mono text-[13px] leading-6 tracking-normal whitespace-pre overflow-auto bg-transparent text-transparent caret-[#1C1917] dark:caret-[#F2EFE9] selection:bg-indigo-500/25 dark:selection:bg-indigo-400/30 focus:outline-none resize-none"
            style={{
              tabSize: 4,
              letterSpacing: 0,
              WebkitTextFillColor: 'transparent',
            }}
          />
        </div>
      </div>

      {/* Quiet IDE Status Strip (real editor cursor & shortcut info only) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 border-t border-[#ECE8DF] dark:border-[#262421] bg-[#F5F2EC]/70 dark:bg-[#1A1917] text-[11px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
        <div className="flex items-center gap-2">
          <span>
            Dòng {cursorPos.line}, Cột {cursorPos.col}
          </span>
          <span aria-hidden="true">·</span>
          <span>{tokenizedLines.length} dòng</span>
          <span aria-hidden="true">·</span>
          <span>Tab = 4 dấu cách</span>
        </div>
        <div className="flex items-center gap-1.5 font-sans">
          <kbd className="px-1.5 py-0.5 rounded border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#141312] font-mono text-[#1C1917] dark:text-[#F2EFE9]">
            Ctrl+Enter
          </kbd>
          <span>Chạy &amp; chấm ngay</span>
        </div>
      </div>
    </div>
  );
};
