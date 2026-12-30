import type { FilterNode } from "@/ee/base/types/base.types";

/**
 * An empty group means "no condition", not "match nothing", so it normalizes
 * away. Pure, and kept out of the query layer so filters can be built (and
 * tested) without pulling in the row cache.
 */
export function normalizeFilter(
  filter: FilterNode | undefined,
): FilterNode | undefined {
  if (!filter) return undefined;
  if ("children" in filter && filter.children.length === 0) return undefined;
  return filter;
}
