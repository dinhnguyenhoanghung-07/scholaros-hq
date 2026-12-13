import React from 'react';
import { MarkdownRenderer, type MarkdownRendererProps } from './MarkdownRenderer';

/**
 * Memoized wrapper around MarkdownRenderer so historical messages do not re-render
 * on every streaming chunk when their content and handlers have not changed.
 */
export const MemoizedMarkdown = React.memo(
  function MemoizedMarkdownInner(props: MarkdownRendererProps) {
    return <MarkdownRenderer {...props} />;
  },
  (prev, next) =>
    prev.content === next.content &&
    prev.compact === next.compact &&
    prev.inlineCodeStyle === next.inlineCodeStyle &&
    prev.onToggleCheckbox === next.onToggleCheckbox &&
    prev.onOpenWikiLink === next.onOpenWikiLink &&
    prev.onExplainCode === next.onExplainCode
);
