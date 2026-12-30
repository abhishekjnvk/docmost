import type { ViewConfig } from "@/ee/base/types/base.types";

/** The width a column gets when nobody resized it. */
export const KANBAN_COLUMN_WIDTH = 280;

/** Narrower than this and a card title breaks on every second word. */
export const KANBAN_COLUMN_MIN_WIDTH = 200;

/** Wider than this and one column crowds the rest of the board off screen. */
export const KANBAN_COLUMN_MAX_WIDTH = 640;

/** One arrow key press, one menu step, and the keyboard nudge. */
export const KANBAN_COLUMN_WIDTH_STEP = 16;

/**
 * A width the board can render: whole pixels inside the column bounds. A stored
 * width can fall outside them - an older default, a hand-edited value - so the
 * clamp runs on the way in and on the way out.
 */
export function clampKanbanColumnWidth(width: number): number {
  if (!Number.isFinite(width)) return KANBAN_COLUMN_WIDTH;
  return Math.min(
    KANBAN_COLUMN_MAX_WIDTH,
    Math.max(KANBAN_COLUMN_MIN_WIDTH, Math.round(width)),
  );
}

/** The width one column renders at: the width stored for it, or the default. */
export function resolveKanbanColumnWidth(
  config: ViewConfig | undefined,
  columnKey: string,
): number {
  const stored = config?.columnWidths?.[columnKey];
  return typeof stored === "number"
    ? clampKanbanColumnWidth(stored)
    : KANBAN_COLUMN_WIDTH;
}

/**
 * The width map to store after resizing one column. A width of `null` - or one
 * back at the default - forgets the column's entry rather than storing it, so
 * the config stays small and a later default change reaches every column nobody
 * ever resized.
 */
export function withKanbanColumnWidth(
  config: ViewConfig | undefined,
  columnKey: string,
  width: number | null,
): Record<string, number> {
  const next: Record<string, number> = { ...(config?.columnWidths ?? {}) };
  const clamped = width === null ? null : clampKanbanColumnWidth(width);
  if (clamped === null || clamped === KANBAN_COLUMN_WIDTH) {
    delete next[columnKey];
  } else {
    next[columnKey] = clamped;
  }
  return next;
}
