import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import {
  KANBAN_COLUMN_WIDTH,
  KANBAN_COLUMN_WIDTH_STEP,
  clampKanbanColumnWidth,
} from "@/ee/base/services/kanban-column-width";

export type KanbanColumnResize = {
  /** The width to render: the live drag width while dragging, else the stored one. */
  width: number;
  isResizing: boolean;
  beginResize: (event: ReactPointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  resizeBy: (delta: number) => void;
  resetWidth: () => void;
};

/**
 * Dragging and nudging one board column wider or narrower.
 *
 * The drag renders locally on every pointermove and only stores the width when
 * the pointer is released, so a drag is one view update instead of fifty. A
 * column dropped back on the default width stores nothing at all.
 */
export function useKanbanColumnResize({
  columnKey,
  width,
  enabled,
  onResize,
}: {
  columnKey: string;
  width: number;
  enabled: boolean;
  onResize: (columnKey: string, width: number | null) => void;
}): KanbanColumnResize {
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const dragWidthRef = useRef<number | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      stopRef.current?.();
    },
    [],
  );

  const commit = useCallback(
    (next: number) => {
      const clamped = clampKanbanColumnWidth(next);
      if (clamped === width) return;
      onResize(columnKey, clamped === KANBAN_COLUMN_WIDTH ? null : clamped);
    },
    [columnKey, width, onResize],
  );

  const beginResize = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();

      const element = event.currentTarget;
      const { pointerId } = event;
      const startX = event.clientX;
      const startWidth = width;
      // The drag starts on the separator, so it keeps the focus that the
      // preventDefault above would otherwise swallow - arrow keys then work.
      element.focus?.();
      element.setPointerCapture?.(pointerId);

      dragWidthRef.current = startWidth;
      setDragWidth(startWidth);

      const move = (moveEvent: PointerEvent) => {
        const next = clampKanbanColumnWidth(
          startWidth + (moveEvent.clientX - startX),
        );
        if (next === dragWidthRef.current) return;
        dragWidthRef.current = next;
        setDragWidth(next);
      };

      const stop = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", stop);
        window.removeEventListener("pointercancel", stop);
        stopRef.current = null;
        element.releasePointerCapture?.(pointerId);
        const final = dragWidthRef.current;
        dragWidthRef.current = null;
        setDragWidth(null);
        if (final !== null) commit(final);
      };

      stopRef.current = stop;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", stop);
      window.addEventListener("pointercancel", stop);
    },
    [enabled, width, commit],
  );

  const resizeBy = useCallback(
    (delta: number) => {
      if (!enabled) return;
      commit(width + delta);
    },
    [enabled, width, commit],
  );

  const resetWidth = useCallback(() => {
    if (!enabled) return;
    commit(KANBAN_COLUMN_WIDTH);
  }, [enabled, commit]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (!enabled) return;
      const step = event.shiftKey
        ? KANBAN_COLUMN_WIDTH_STEP * 3
        : KANBAN_COLUMN_WIDTH_STEP;
      let next: number | null = null;
      if (event.key === "ArrowLeft") next = width - step;
      else if (event.key === "ArrowRight") next = width + step;
      else if (event.key === "Home") next = KANBAN_COLUMN_WIDTH;
      if (next === null) return;
      event.preventDefault();
      event.stopPropagation();
      commit(next);
    },
    [enabled, width, commit],
  );

  return {
    width: dragWidth ?? width,
    isResizing: dragWidth !== null,
    beginResize,
    onKeyDown,
    resizeBy,
    resetWidth,
  };
}
