import type { IBaseRow } from "@/ee/base/types/base.types";

/**
 * A cell value that carries nothing a reader would see: an absent value, a
 * blank string, or an empty list. Stored rows can hold any of them for the
 * same "not filled in", so they are treated as one thing.
 */
export function isEmptyCellValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Whether the row holds anything at all - a title or any field. A row created
 * by an add-row affordance starts with nothing, and keeps nothing if the
 * reader moves on, so card views skip it: there is no card to draw. The table
 * still lists it, which is where it can be filled in or removed.
 */
export function rowHasValues(
  row: Pick<IBaseRow, "cells"> | undefined,
): boolean {
  const cells = row?.cells ?? {};
  return Object.values(cells).some((value) => !isEmptyCellValue(value));
}
