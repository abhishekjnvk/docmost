import { useTranslation } from "react-i18next";
import { IBase, IBaseView } from "@/ee/base/types/base.types";
import { useUpdateKanbanConfig } from "@/ee/base/queries/base-view-query";
import { KanbanCardProperties } from "@/ee/base/components/kanban/kanban-card-properties";

type KanbanPropertiesProps = {
  opened?: boolean;
  onClose?: () => void;
  base: IBase;
  view: IBaseView;
  pageId: string;
  title?: string;
  children: React.ReactNode;
};

/**
 * The board's own field picker. It writes `config.kanban.propertyIds` rather
 * than the view's `visiblePropertyIds`, so the fields a card repeats and the
 * columns a table lists are two separate choices - the same split the timeline
 * already has between its bar and its table panel. Nothing is picked by
 * default: a card shows its title until fields are chosen here.
 */
export function KanbanProperties({
  opened,
  onClose,
  base,
  view,
  pageId,
  title,
  children,
}: KanbanPropertiesProps) {
  const { t } = useTranslation();
  const updateKanbanConfig = useUpdateKanbanConfig(pageId, view.id);
  const propertyIds = view.config?.kanban?.propertyIds ?? [];

  const savePropertyIds = (ids: string[]) => {
    const unchanged =
      ids.length === propertyIds.length &&
      ids.every((id, i) => id === propertyIds[i]);
    if (!unchanged) updateKanbanConfig({ propertyIds: ids });
  };

  return (
    <KanbanCardProperties
      opened={opened}
      onClose={onClose}
      base={base}
      view={view}
      pageId={pageId}
      title={title ?? t("Card properties")}
      visibleIds={propertyIds}
      order={propertyIds}
      onChangeVisible={savePropertyIds}
      onChangeOrder={(ids) =>
        savePropertyIds(ids.filter((id) => propertyIds.includes(id)))
      }
    >
      {children}
    </KanbanCardProperties>
  );
}
