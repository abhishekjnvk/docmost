import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  IBase,
  IBaseProperty,
  IBaseView,
  KanbanColumn as KanbanColumnType,
} from "@/ee/base/types/base.types";

const fixture = vi.hoisted(() => ({ rows: [] as unknown[] }));

vi.mock("@/main.tsx", async () => ({
  queryClient: new (await import("@tanstack/react-query")).QueryClient(),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/{{(\w+)}}/g, (_match, name) => String(values?.[name] ?? "")),
    i18n: { language: "en-US" },
  }),
}));
vi.mock("@mantine/notifications", () => ({ notifications: { show: vi.fn() } }));
// jsdom has no layout, so the drag auto-scroll has nothing to measure.
vi.mock("@/ee/base/hooks/use-kanban-autoscroll", () => ({
  useKanbanBoardAutoScroll: () => {},
  useKanbanColumnAutoScroll: () => {},
}));
vi.mock("@/ee/base/services/base-service", () => ({
  createRow: vi.fn(),
  updateRow: vi.fn(),
  reorderRow: vi.fn(),
  updateView: vi.fn(),
  updateProperty: vi.fn(),
}));
vi.mock("@/ee/base/queries/base-row-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/ee/base/queries/base-row-query")>()),
  useBaseRowsQuery: () => ({
    data: { pages: [{ items: fixture.rows }], pageParams: [null] },
    isSuccess: true,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
  }),
  useKanbanCreateCardMutation: () => ({ mutate: vi.fn() }),
}));

import { queryClient } from "@/main.tsx";
import { KanbanColumn } from "./kanban-column";
import {
  KANBAN_COLUMN_MIN_WIDTH,
  KANBAN_COLUMN_WIDTH,
  withKanbanColumnWidth,
} from "@/ee/base/services/kanban-column-width";
import {
  pointer,
  restorePointerCapture,
  stubPointerEvents,
} from "@/ee/base/components/timeline/pointer-test-utils";

const property = (
  id: string,
  name: string,
  type: string,
  isPrimary = false,
  typeOptions: Record<string, unknown> = {},
) =>
  ({
    id,
    pageId: "base-1",
    name,
    type,
    position: id,
    isPrimary,
    typeOptions,
  }) as unknown as IBaseProperty;

const statusProperty = property("status", "Status", "status", false, {
  choices: [
    { id: "todo", name: "To do", color: "gray" },
    { id: "done", name: "Done", color: "green" },
  ],
  choiceOrder: ["todo", "done"],
});

const base = {
  id: "base-1",
  spaceId: "space-1",
  name: "Plan",
  properties: [property("title", "Title", "text", true), statusProperty],
  views: [],
} as unknown as IBase;

const baseViewConfig = { groupByPropertyId: "status" };

const todoColumn = {
  key: "todo",
  name: "To do",
  color: "gray",
  isNoValue: false,
} as KanbanColumnType;

type HarnessProps = {
  canEdit?: boolean;
  columnWidths?: Record<string, number>;
  onResize?: (columnKey: string, width: number | null) => void;
};

// Stands in for the board: it keeps the width map the board would store.
function Harness({ canEdit = true, columnWidths, onResize }: HarnessProps) {
  const [widths, setWidths] = useState<Record<string, number>>(
    columnWidths ?? {},
  );
  const view = {
    id: "v1",
    pageId: "base-1",
    name: "Board",
    type: "kanban",
    position: "a0",
    config: { ...baseViewConfig, columnWidths: widths },
  } as unknown as IBaseView;

  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider env="test">
        <KanbanColumn
          base={base}
          view={view}
          pageId="base-1"
          column={todoColumn}
          viewFilter={undefined}
          groupByPropertyId="status"
          groupByProperty={statusProperty}
          canEdit={canEdit}
          onOpenRow={vi.fn()}
          onHide={vi.fn()}
          onResize={(columnKey, width) => {
            onResize?.(columnKey, width);
            setWidths(
              withKanbanColumnWidth(
                { ...baseViewConfig, columnWidths: widths },
                columnKey,
                width,
              ),
            );
          }}
          registerCardRef={vi.fn()}
          registerColumnRows={vi.fn()}
        />
      </MantineProvider>
    </QueryClientProvider>
  );
}

function renderColumn(props: HarnessProps = {}) {
  return render(<Harness {...props} />);
}

const columnEl = () =>
  document.querySelector<HTMLElement>('[data-column-key="todo"]')!;
const columnWidth = () => columnEl().style.width;
const resizeHandle = () =>
  screen.getByRole("separator", { name: "Resize column" });

beforeEach(() => {
  fixture.rows = [];
  queryClient.clear();
  stubPointerEvents();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  );
});

afterEach(() => {
  cleanup();
  restorePointerCapture();
  vi.unstubAllGlobals();
});

describe("kanban column width", () => {
  it("renders a column nobody resized at the default width", () => {
    renderColumn();
    expect(columnWidth()).toBe(`${KANBAN_COLUMN_WIDTH}px`);
  });

  it("renders a column at the width stored for it", () => {
    renderColumn({ columnWidths: { todo: 320 } });
    expect(columnWidth()).toBe("320px");
  });

  it("widens the column while dragging and stores the width on release", () => {
    const onResize = vi.fn();
    renderColumn({ onResize });

    fireEvent.pointerDown(resizeHandle(), pointer(500, { button: 0, buttons: 1 }));
    fireEvent.pointerMove(window, pointer(548, { buttons: 1 }));

    expect(columnWidth()).toBe("328px");
    expect(document.activeElement).toBe(resizeHandle());
    expect(onResize).not.toHaveBeenCalled();

    fireEvent.pointerUp(window, pointer(548, { button: 0, buttons: 0 }));

    expect(onResize).toHaveBeenCalledWith("todo", 328);
    expect(columnWidth()).toBe("328px");
  });

  it("narrows down to the minimum width and no further", () => {
    const onResize = vi.fn();
    renderColumn({ onResize });

    fireEvent.pointerDown(resizeHandle(), pointer(500, { button: 0, buttons: 1 }));
    fireEvent.pointerMove(window, pointer(100, { buttons: 1 }));
    fireEvent.pointerUp(window, pointer(100, { button: 0, buttons: 0 }));

    expect(onResize).toHaveBeenCalledWith("todo", KANBAN_COLUMN_MIN_WIDTH);
    expect(columnWidth()).toBe(`${KANBAN_COLUMN_MIN_WIDTH}px`);
  });

  it("forgets the stored width when a column is dragged back to the default", () => {
    const onResize = vi.fn();
    renderColumn({ columnWidths: { todo: 400 }, onResize });

    fireEvent.pointerDown(resizeHandle(), pointer(500, { button: 0, buttons: 1 }));
    fireEvent.pointerMove(window, pointer(380, { buttons: 1 }));
    fireEvent.pointerUp(window, pointer(380, { button: 0, buttons: 0 }));

    expect(onResize).toHaveBeenCalledWith("todo", null);
    expect(columnWidth()).toBe(`${KANBAN_COLUMN_WIDTH}px`);
  });

  it("stores nothing when the pointer comes back where it started", () => {
    const onResize = vi.fn();
    renderColumn({ columnWidths: { todo: 400 }, onResize });

    fireEvent.pointerDown(resizeHandle(), pointer(500, { button: 0, buttons: 1 }));
    fireEvent.pointerMove(window, pointer(540, { buttons: 1 }));
    fireEvent.pointerMove(window, pointer(500, { buttons: 1 }));
    fireEvent.pointerUp(window, pointer(500, { button: 0, buttons: 0 }));

    expect(onResize).not.toHaveBeenCalled();
    expect(columnWidth()).toBe("400px");
  });

  it("resizes from the keyboard, a step at a time and a reset on Home", () => {
    const onResize = vi.fn();
    renderColumn({ onResize });
    const handle = resizeHandle();

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onResize).toHaveBeenLastCalledWith("todo", 296);
    expect(columnWidth()).toBe("296px");

    fireEvent.keyDown(handle, { key: "ArrowRight", shiftKey: true });
    expect(onResize).toHaveBeenLastCalledWith("todo", 344);

    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(onResize).toHaveBeenLastCalledWith("todo", 328);

    fireEvent.keyDown(handle, { key: "Home" });
    expect(onResize).toHaveBeenLastCalledWith("todo", null);
    expect(columnWidth()).toBe(`${KANBAN_COLUMN_WIDTH}px`);
  });

  it("resets on a double click", () => {
    const onResize = vi.fn();
    renderColumn({ columnWidths: { todo: 400 }, onResize });

    fireEvent.doubleClick(resizeHandle());

    expect(onResize).toHaveBeenCalledWith("todo", null);
    expect(columnWidth()).toBe(`${KANBAN_COLUMN_WIDTH}px`);
  });

  it("shows no resize handle to a reader who cannot edit, but keeps the width", () => {
    renderColumn({ canEdit: false, columnWidths: { todo: 320 } });

    expect(screen.queryByRole("separator", { name: "Resize column" })).toBeNull();
    expect(columnWidth()).toBe("320px");
  });

  it("resizes from the column menu", async () => {
    const onResize = vi.fn();
    renderColumn({ onResize, columnWidths: { todo: 320 } });

    fireEvent.click(screen.getByRole("button", { name: "Column options" }));
    fireEvent.click(await screen.findByText("Wider"));
    expect(onResize).toHaveBeenLastCalledWith("todo", 336);
    await waitFor(() => expect(columnWidth()).toBe("336px"));

    fireEvent.click(screen.getByText("Reset width"));
    expect(onResize).toHaveBeenLastCalledWith("todo", null);
    await waitFor(() => expect(columnWidth()).toBe(`${KANBAN_COLUMN_WIDTH}px`));
  });
});

describe("kanban column rows", () => {
  it("draws no card for a row with nothing in it", () => {
    fixture.rows = [
      { id: "blank", pageId: "base-1", cells: {}, position: "a0" },
      { id: "filled", pageId: "base-1", cells: { title: "Launch" }, position: "a1" },
    ];
    renderColumn();

    expect(screen.getByText("Launch")).toBeTruthy();
    expect(screen.queryByText("Untitled")).toBeNull();
  });

  it("keeps a card whose title is empty but which does hold a value", () => {
    fixture.rows = [
      { id: "untitled", pageId: "base-1", cells: { status: "todo" }, position: "a0" },
    ];
    renderColumn();

    expect(screen.getByText("Untitled")).toBeTruthy();
  });
});
