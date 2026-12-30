import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { IBase, IBaseProperty, IBaseView } from "@/ee/base/types/base.types";
import { NO_VALUE_CHOICE_ID } from "@/ee/base/types/base.types";
import { useKanbanColumns } from "./use-kanban-columns";

const statusProperty = {
  id: "status",
  pageId: "base-1",
  name: "Status",
  type: "status",
  position: "a1",
  isPrimary: false,
  typeOptions: {
    choices: [
      { id: "todo", name: "To do", color: "gray" },
      { id: "done", name: "Done", color: "green" },
    ],
    choiceOrder: ["todo", "done"],
  },
} as unknown as IBaseProperty;

const base = {
  id: "base-1",
  properties: [statusProperty],
  views: [],
} as unknown as IBase;

const viewWith = (config: Record<string, unknown>) =>
  ({
    id: "v1",
    pageId: "base-1",
    name: "Board",
    type: "kanban",
    position: "a0",
    config: { groupByPropertyId: "status", ...config },
  }) as unknown as IBaseView;

describe("useKanbanColumns", () => {
  it("shows a column for every choice plus the rows with no value", () => {
    const { result } = renderHook(() => useKanbanColumns(base, viewWith({})));
    expect(result.current.columns.map((c) => c.key)).toEqual([
      "todo",
      "done",
      NO_VALUE_CHOICE_ID,
    ]);
  });

  it("keeps the no-value column when a saved order forgot it", () => {
    const { result } = renderHook(() =>
      useKanbanColumns(base, viewWith({ choiceOrder: ["done", "todo"] })),
    );
    expect(result.current.allGroups.map((g) => g.key)).toEqual([
      "done",
      "todo",
      NO_VALUE_CHOICE_ID,
    ]);
    expect(result.current.columns.map((c) => c.key)).toEqual([
      "done",
      "todo",
      NO_VALUE_CHOICE_ID,
    ]);
  });

  it("still lets someone hide it, and keeps it listed so they can bring it back", () => {
    const { result } = renderHook(() =>
      useKanbanColumns(
        base,
        viewWith({ choiceOrder: ["todo", "done"], hiddenChoiceIds: [NO_VALUE_CHOICE_ID] }),
      ),
    );
    expect(result.current.columns.map((c) => c.key)).toEqual(["todo", "done"]);
    const noValue = result.current.allGroups.find((g) => g.key === NO_VALUE_CHOICE_ID);
    expect(noValue?.hidden).toBe(true);
    expect(noValue?.isNoValue).toBe(true);
  });

  it("orders the no-value column last after a choice is hidden", () => {
    const { result } = renderHook(() =>
      useKanbanColumns(base, viewWith({ choiceOrder: ["todo"], hiddenChoiceIds: ["done"] })),
    );
    expect(result.current.columns.map((c) => c.key)).toEqual(["todo", NO_VALUE_CHOICE_ID]);
  });
});
