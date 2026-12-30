import {
  NO_VALUE_CHOICE_ID,
  FilterGroup,
  FilterNode,
} from "@/ee/base/types/base.types";
import { normalizeFilter } from "@/ee/base/services/normalize-filter";

const isEmptyCondition = (propertyId: string) =>
  ({ propertyId, op: "isEmpty" as const });

/**
 * The rows whose property holds no value, inside the view's own filter. Boards
 * use it for their "No value" column, calendars for their unscheduled list:
 * both are the place a row goes when the property a view is built on is empty.
 */
export function buildEmptyValueFilter(
  viewFilter: FilterGroup | undefined,
  propertyId: string,
): FilterNode {
  return combineWithViewFilter(viewFilter, isEmptyCondition(propertyId));
}

/** One board column: a choice's rows, or the rows with no value at all. */
export function buildColumnFilter(
  viewFilter: FilterGroup | undefined,
  groupByPropertyId: string,
  columnKey: string,
): FilterNode | undefined {
  if (columnKey === NO_VALUE_CHOICE_ID) {
    return buildEmptyValueFilter(viewFilter, groupByPropertyId);
  }
  return combineWithViewFilter(viewFilter, {
    propertyId: groupByPropertyId,
    op: "eq",
    value: columnKey,
  });
}

function combineWithViewFilter(
  viewFilter: FilterGroup | undefined,
  condition: FilterNode,
): FilterNode {
  const children: FilterGroup["children"] = viewFilter?.children?.length
    ? [viewFilter, condition]
    : [condition];
  return normalizeFilter({ op: "and", children });
}
