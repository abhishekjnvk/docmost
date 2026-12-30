import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type {
  FilterGroup,
  IBaseProperty,
  IBaseRow,
} from "@/ee/base/types/base.types";
import { useBaseRowsQuery } from "@/ee/base/queries/base-row-query";
import { buildEmptyValueFilter } from "@/ee/base/services/property-value-filter";
import { rowHasValues } from "@/ee/base/services/row-values";
import classes from "@/ee/base/styles/calendar.module.css";

/** How many unscheduled records the strip lists before it stops and counts. */
const UNSCHEDULED_LIMIT = 30;

type CalendarUnscheduledProps = {
  pageId: string;
  datePropertyId: string;
  viewFilter: FilterGroup | undefined;
  titleProperty: IBaseProperty | undefined;
  onOpenRow: (rowId: string) => void;
};

function rowTitle(row: IBaseRow, titleProperty: IBaseProperty | undefined) {
  const value = titleProperty ? row.cells[titleProperty.id] : undefined;
  return typeof value === "string" && value.trim() ? value : undefined;
}

/**
 * The records a calendar cannot plot: they carry no value for the date property
 * it is built on, so the month and week grids never see them. Listed here
 * instead of dropped, so nothing in the base is invisible from this view.
 */
export function CalendarUnscheduled({
  pageId,
  datePropertyId,
  viewFilter,
  titleProperty,
  onOpenRow,
}: CalendarUnscheduledProps) {
  const { t } = useTranslation();
  const filter = useMemo(
    () => buildEmptyValueFilter(viewFilter, datePropertyId),
    [viewFilter, datePropertyId],
  );
  const query = useBaseRowsQuery(pageId, filter, undefined);

  const rows = useMemo(() => {
    const seen = new Set<string>();
    const flat: IBaseRow[] = [];
    for (const page of query.data?.pages ?? []) {
      for (const row of page.items) {
        if (seen.has(row.id) || !rowHasValues(row)) continue;
        seen.add(row.id);
        flat.push(row);
      }
    }
    return flat;
  }, [query.data]);

  if (rows.length === 0) return null;

  const shown = rows.slice(0, UNSCHEDULED_LIMIT);

  return (
    <div className={classes.unscheduled}>
      <span className={classes.unscheduledLabel}>
        {t("Unscheduled")}
        <span className={classes.unscheduledCount}>{rows.length}</span>
      </span>
      <div className={classes.unscheduledRows}>
        {shown.map((row) => (
          <button
            key={row.id}
            type="button"
            className={classes.unscheduledRow}
            onClick={() => onOpenRow(row.id)}
          >
            {rowTitle(row, titleProperty) ?? t("Untitled")}
          </button>
        ))}
        {rows.length > shown.length && (
          <span className={classes.unscheduledMore}>
            {t("+{{count}} more", { count: rows.length - shown.length })}
          </span>
        )}
      </div>
    </div>
  );
}
