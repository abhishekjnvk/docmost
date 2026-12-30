import type { IBaseRow } from "@/ee/base/types/base.types";
import { isEmptyCellValue } from "@/ee/base/services/row-values";

/**
 * A card affordance - kanban's "+ New row", the timeline's new-row line, a
 * calendar slot - has to write the row before the record modal can open on it.
 * Remembering the cells that affordance wrote lets the modal tell, when it
 * closes, whether the row still holds exactly what was seeded (nothing typed,
 * nothing picked) and can be dropped again instead of left as an empty card.
 *
 * Module state on purpose: this is a one-shot, session-only note about rows
 * created moments ago, not data any view renders.
 */
const seededCells = new Map<string, string>();

const keyOf = (pageId: string, rowId: string) => `${pageId}:${rowId}`;

/**
 * A comparable fingerprint of a row's cells: empty values dropped, keys sorted
 * so a server round trip that reorders them still matches.
 */
export function cellsKey(cells: IBaseRow["cells"] | undefined): string {
  const entries = Object.entries(cells ?? {})
    .filter(([, value]) => !isEmptyCellValue(value))
    .map(([id, value]) => [id, value] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return JSON.stringify(entries);
}

/** Note a row that was just created, with the cells the affordance seeded. */
export function rememberNewRow(
  row: Pick<IBaseRow, "id" | "pageId" | "cells">,
): void {
  seededCells.set(keyOf(row.pageId, row.id), cellsKey(row.cells));
}

/** The seed for a row, consumed: a card is only ever discarded once. */
export function takeNewRowCells(
  pageId: string,
  rowId: string,
): string | undefined {
  const key = keyOf(pageId, rowId);
  const cells = seededCells.get(key);
  seededCells.delete(key);
  return cells;
}

/** Drop the note without acting on it, e.g. when the row is deleted outright. */
export function forgetNewRow(pageId: string, rowId: string): void {
  seededCells.delete(keyOf(pageId, rowId));
}

/** Reset the module between tests. */
export function clearNewRowGuards(): void {
  seededCells.clear();
}
