import { useCallback, useEffect, useRef, useState } from 'react';

export interface ScrollMetrics {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
}

export function isNearBottom(metrics: ScrollMetrics, threshold = 80): boolean {
  const { scrollHeight, scrollTop, clientHeight } = metrics;
  if (scrollHeight <= clientHeight) return true;
  return scrollHeight - (scrollTop + clientHeight) <= threshold;
}

export function shouldUnpinOnKeyDown(key: string): boolean {
  return key === 'ArrowUp' || key === 'PageUp' || key === 'Home';
}

export function shouldPinOnKeyDown(key: string): boolean {
  return key === 'End';
}

export interface UseSmartChatScrollOptions {
  enabled?: boolean;
  threadId: string;
  messageCount: number;
  isStreaming: boolean;
  streamingSignature: string | number;
  bottomThreshold?: number;
}

export function useSmartChatScroll({
  enabled = true,
  threadId,
  messageCount,
  isStreaming,
  streamingSignature,
  bottomThreshold = 80,
}: UseSmartChatScrollOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const isPinnedRef = useRef(true);
  const [isPinnedToBottom, setIsPinnedToBottom] = useState(true);
  const programmaticScrollRef = useRef(false);
  const programmaticRafRef = useRef<number | null>(null);
  const lastScrollTopRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const setPinnedState = useCallback((next: boolean) => {
    isPinnedRef.current = next;
    setIsPinnedToBottom((prev) => (prev === next ? prev : next));
  }, []);

  const applyImmediateScrollToBottom = useCallback((el: HTMLDivElement) => {
    programmaticScrollRef.current = true;
    el.scrollTop = el.scrollHeight;
    lastScrollTopRef.current = el.scrollTop;
    if (programmaticRafRef.current !== null) {
      cancelAnimationFrame(programmaticRafRef.current);
    }
    programmaticRafRef.current = requestAnimationFrame(() => {
      programmaticScrollRef.current = false;
      programmaticRafRef.current = null;
    });
  }, []);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = 'smooth') => {
      const el = containerRef.current;
      setPinnedState(true);
      if (!el) return;
      if (behavior === 'auto') {
        applyImmediateScrollToBottom(el);
        return;
      }
      programmaticScrollRef.current = true;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      lastScrollTopRef.current = el.scrollTop;
      if (programmaticRafRef.current !== null) {
        cancelAnimationFrame(programmaticRafRef.current);
      }
      programmaticRafRef.current = requestAnimationFrame(() => {
        programmaticScrollRef.current = false;
        programmaticRafRef.current = null;
      });
    },
    [applyImmediateScrollToBottom, setPinnedState]
  );

  const forcePinToBottom = useCallback(
    (behavior: ScrollBehavior = 'auto') => {
      setPinnedState(true);
      const el = containerRef.current;
      if (!el) return;
      if (behavior === 'auto') {
        applyImmediateScrollToBottom(el);
      } else {
        scrollToBottom(behavior);
      }
    },
    [applyImmediateScrollToBottom, scrollToBottom, setPinnedState]
  );

  useEffect(() => {
    if (!enabled) return;
    const el = containerRef.current;
    if (!el) return;

    lastScrollTopRef.current = el.scrollTop;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY < 0) {
        setPinnedState(false);
      } else if (e.deltaY > 0 && isNearBottom(el, bottomThreshold)) {
        setPinnedState(true);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0]?.clientY;
      if (touchStartYRef.current !== null && currentY !== undefined) {
        // Finger moving down means user is pulling down to read older messages above.
        if (currentY - touchStartYRef.current > 6) {
          setPinnedState(false);
        }
        touchStartYRef.current = currentY;
      }
    };

    const handleTouchEnd = () => {
      touchStartYRef.current = null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      // Clicking on the vertical scrollbar track counts as manual scroll intent.
      if (e.offsetX >= el.clientWidth - 4) {
        programmaticScrollRef.current = false;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable)
      ) {
        return;
      }
      if (shouldUnpinOnKeyDown(e.key)) {
        setPinnedState(false);
      } else if (shouldPinOnKeyDown(e.key)) {
        setPinnedState(true);
      }
    };

    const handleScroll = () => {
      const currentTop = el.scrollTop;
      const scrolledUp = currentTop < lastScrollTopRef.current - 2;
      lastScrollTopRef.current = currentTop;

      if (programmaticScrollRef.current) {
        return;
      }

      const near = isNearBottom(el, bottomThreshold);
      if (scrolledUp && !near) {
        setPinnedState(false);
      } else if (near) {
        setPinnedState(true);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: true });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('pointerdown', handlePointerDown, { passive: true });
    el.addEventListener('keydown', handleKeyDown);
    el.addEventListener('scroll', handleScroll, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    const contentEl = contentRef.current;
    if (contentEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (isPinnedRef.current && containerRef.current) {
          applyImmediateScrollToBottom(containerRef.current);
        }
      });
      resizeObserver.observe(contentEl);
    }

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('keydown', handleKeyDown);
      el.removeEventListener('scroll', handleScroll);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (programmaticRafRef.current !== null) {
        cancelAnimationFrame(programmaticRafRef.current);
        programmaticRafRef.current = null;
      }
    };
  }, [applyImmediateScrollToBottom, bottomThreshold, enabled, setPinnedState]);

  // Re-pin on thread change or initial open.
  useEffect(() => {
    if (!enabled) return;
    setPinnedState(true);
    const raf = requestAnimationFrame(() => {
      if (containerRef.current) {
        applyImmediateScrollToBottom(containerRef.current);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [applyImmediateScrollToBottom, enabled, setPinnedState, threadId]);

  // Follow new messages and streaming chunks only while pinned.
  useEffect(() => {
    if (!enabled || !isPinnedRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    applyImmediateScrollToBottom(el);
  }, [applyImmediateScrollToBottom, enabled, isStreaming, messageCount, streamingSignature]);

  return {
    containerRef,
    contentRef,
    isPinnedToBottom,
    isUserReadingHistory: !isPinnedToBottom,
    showScrollToBottom: !isPinnedToBottom,
    scrollToBottom,
    forcePinToBottom,
  };
}
