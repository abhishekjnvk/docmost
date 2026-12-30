import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { notifications } from "@mantine/notifications";
import { IBase, IBaseRow } from "@/ee/base/types/base.types";
import { useBaseQuery } from "@/ee/base/queries/base-query";
import { BaseEditableProvider } from "@/ee/base/context/base-editable";
import { useRelationRowHref } from "@/ee/base/hooks/use-relation-row-href";
import type { RelatedRowTarget } from "@/ee/base/hooks/use-row-detail-modal";
import { RowDetailModal } from "./row-detail-modal";

type RelatedRowModalProps = {
  target: RelatedRowTarget;
  onClose: () => void;
};

/**
 * Shows a record of another base, opened from a relation chip, without
 * navigating away: the current page stays behind the modal and the related
 * base's own permissions decide whether the record can be edited.
 */
function RelatedRowModal({ target, onClose }: RelatedRowModalProps) {
  const { t } = useTranslation();
  const baseQuery = useBaseQuery(target.baseId);
  const rowHref = useRelationRowHref(target.baseId);
  const pageUrl = useMemo(
    () => rowHref(target.rowId),
    [rowHref, target.rowId],
  );

  useEffect(() => {
    if (!baseQuery.isError) return;
    notifications.show({
      message: t("This record is not available"),
      color: "red",
    });
    onClose();
  }, [baseQuery.isError, onClose, t]);

  if (!baseQuery.data) return null;

  const base: IBase = baseQuery.data;
  // The related base's rows are not loaded on this page, so the record is
  // fetched by id and there is no record to step to.
  const rows: IBaseRow[] = [];

  return (
    <BaseEditableProvider editable={base.permissions?.canEdit === true}>
      <RowDetailModal
        base={base}
        rows={rows}
        openRowId={target.rowId}
        onClose={onClose}
        onNavigate={() => {}}
        pageUrl={pageUrl ?? null}
      />
    </BaseEditableProvider>
  );
}

type BaseRowDetailProps = {
  base: IBase;
  rows: IBaseRow[];
  openRowId: string | null;
  relatedRow: RelatedRowTarget | null;
  onClose: () => void;
  onNavigate: (rowId: string) => void;
};

/**
 * The record modal of the current base, or of a related base when a relation
 * chip asked for one. Both live in the same place so only one can be open.
 */
export function BaseRowDetailModal({
  base,
  rows,
  openRowId,
  relatedRow,
  onClose,
  onNavigate,
}: BaseRowDetailProps) {
  if (relatedRow) {
    return (
      <RelatedRowModal
        key={`${relatedRow.baseId}:${relatedRow.rowId}`}
        target={relatedRow}
        onClose={onClose}
      />
    );
  }
  return (
    <RowDetailModal
      base={base}
      rows={rows}
      openRowId={openRowId}
      onClose={onClose}
      onNavigate={onNavigate}
    />
  );
}
