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

/**
 * Whether the row carries a title. A card view has nothing to name a title-less
 * row with but an "Untitled" chip, which on a calendar reads as a blank record
 * sitting on a day, so the grid leaves those out. Rows without a primary
 * property to read are all "titled": there is nothing to be blank.
 */
export function rowHasTitle(
  row: Pick<IBaseRow, "cells">,
  titlePropertyId: string | undefined,
): boolean {
  if (!titlePropertyId) return true;
  const title = row.cells[titlePropertyId];
  return typeof title === "string" ? title.trim() !== "" : !isEmptyCellValue(title);
}
