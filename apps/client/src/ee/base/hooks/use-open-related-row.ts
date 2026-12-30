import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Opens a row of any base in the record modal without leaving the page.
 *
 * The row detail modal is driven by `?row=&rowBase=`, so a related row opens
 * where it was clicked: the current base stays on screen behind the modal.
 */
export function useOpenRelatedRow(): (baseId: string, rowId: string) => void {
  const [searchParams, setSearchParams] = useSearchParams();

  return useCallback(
    (baseId: string, rowId: string) => {
      const next = new URLSearchParams(searchParams);
      next.set("row", rowId);
      next.set("rowBase", baseId);
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );
}

/** A plain left click: no modifier asking the browser for a new tab or window. */
export function isPlainClick(event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
