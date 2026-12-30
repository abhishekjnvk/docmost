import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import * as liveRegion from "@atlaskit/pragmatic-drag-and-drop-live-region";
import type { IBaseRow } from "@/ee/base/types/base.types";
import { useDeleteRowMutation } from "@/ee/base/queries/base-row-query";
import { cellsKey, takeNewRowCells } from "@/ee/base/services/new-row-guard";

/**
 * Drops the record a card affordance created when the record modal closes
 * before anything was entered into it. Rows the affordance did not create are
 * left alone, and so is a card the reader touched in any way.
 */
export function useDiscardUntouchedRow(pageId: string) {
  const deleteRow = useDeleteRowMutation();
  const { t } = useTranslation();

  return useCallback(
    (row: Pick<IBaseRow, "id" | "cells"> | undefined) => {
      if (!row) return;
      const seeded = takeNewRowCells(pageId, row.id);
      if (seeded === undefined || seeded !== cellsKey(row.cells)) return;
      deleteRow.mutate({ rowId: row.id, pageId });
      liveRegion.announce(t("Discarded an empty record"));
    },
    [pageId, deleteRow, t],
  );
}
