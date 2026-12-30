import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IBase, IBaseProperty, IBaseRow, IBaseView } from "@/ee/base/types/base.types";

vi.mock("@/main.tsx", async () => ({
  queryClient: new (await import("@tanstack/react-query")).QueryClient(),
}));
vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/{{(\w+)}}/g, (_match, name) => String(values?.[name] ?? "")),
    i18n: { language: "en-US" },
  }),
}));
vi.mock("@/ee/base/hooks/use-kanban-autoscroll", () => ({
  useKanbanBoardAutoScroll: () => {},
  useKanbanColumnAutoScroll: () => {},
}));

import { KanbanCard } from "./kanban-card";

const property = (
  id: string,
  name: string,
  type: string,
  isPrimary = false,
  typeOptions: Record<string, unknown> = {},
) =>
  ({ id, pageId: "base-1", name, type, position: id, typeOptions, isPrimary }) as unknown as IBaseProperty;

const base = {
  id: "base-1",
  spaceId: "space-1",
  name: "Plan",
  properties: [
    property("title", "Title", "text", true),
    property("status", "Status", "select", false, {
      choices: [{ id: "doing", name: "Doing", color: "blue" }],
    }),
    property("owner", "Owner", "text"),
  ],
  views: [],
} as unknown as IBase;

const row = {
  id: "r1",
  pageId: "base-1",
  position: "a0",
  cells: { title: "Launch", status: "doing", owner: "Ada" },
} as unknown as IBaseRow;

const view = (config: Record<string, unknown>) =>
  ({ id: "v1", pageId: "base-1", name: "Board", type: "kanban", config }) as unknown as IBaseView;

function renderCard(config: Record<string, unknown>) {
  const onOpen = vi.fn();
  render(
    <MantineProvider env="test">
      <KanbanCard base={base} view={view(config)} row={row} columnKey="doing" onOpen={onOpen} />
    </MantineProvider>,
  );
  return { onOpen };
}

beforeEach(() => {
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
  vi.unstubAllGlobals();
});

describe("KanbanCard", () => {
  it("shows the title alone until the board picks fields", () => {
    renderCard({ visiblePropertyIds: ["status", "owner"] });

    expect(screen.getByText("Launch")).toBeTruthy();
    // the table's visible columns are not the card's fields
    expect(screen.queryByText("Ada")).toBeNull();
    expect(screen.queryByText("Doing")).toBeNull();
  });

  it("repeats the fields the board lists, in its order", () => {
    renderCard({ kanban: { propertyIds: ["owner", "status"] } });

    const fields = Array.from(
      document.querySelectorAll("[class*='cardField']"),
    ).map((el) => el.textContent);
    expect(fields).toEqual(["Ada", "Doing"]);
  });

  it("leaves the title out when the board's list names it", () => {
    renderCard({ kanban: { propertyIds: ["title", "owner"] } });

    expect(screen.getAllByText("Launch")).toHaveLength(1);
    expect(screen.getByText("Ada")).toBeTruthy();
  });

  it("opens the row from the card", () => {
    const { onOpen } = renderCard({});
    fireEvent.click(screen.getByText("Launch"));
    expect(onOpen).toHaveBeenCalledWith("r1");
  });
});
