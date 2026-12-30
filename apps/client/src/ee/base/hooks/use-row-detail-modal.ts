import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

const PARAM = "row";
const BASE_PARAM = "rowBase";

export type RelatedRowTarget = { baseId: string; rowId: string };

export function useRowDetailModal(baseId: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const rowParam = searchParams.get(PARAM);
  const baseParam = searchParams.get(BASE_PARAM);
  const openRowId = rowParam && baseParam === baseId ? rowParam : null;
  // A row of another base, opened from a relation chip on this page.
  const relatedRow: RelatedRowTarget | null =
    rowParam && baseParam && baseParam !== baseId
      ? { baseId: baseParam, rowId: rowParam }
      : null;

  const openRow = useCallback(
    (rowId: string, options?: { replace?: boolean }) => {
      const next = new URLSearchParams(searchParams);
      next.set(PARAM, rowId);
      next.set(BASE_PARAM, baseId);
      // Prev/next inside the modal replaces the entry so Back leaves the
      // modal instead of replaying every visited record.
      setSearchParams(next, { replace: options?.replace ?? false });
    },
    [searchParams, setSearchParams, baseId],
  );

  const closeRow = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete(PARAM);
    next.delete(BASE_PARAM);
    setSearchParams(next, { replace: false });
  }, [searchParams, setSearchParams]);

  return { openRowId, openRow, closeRow, relatedRow };
}
