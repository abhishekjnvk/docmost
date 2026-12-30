import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IBase, IBaseProperty, IBaseView } from "@/ee/base/types/base.types";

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
vi.mock("@/mantine/notifications", () => ({ notifications: { show: vi.fn() } }));
vi.mock("@/ee/base/services/base-service", () => ({
  createView: vi.fn(),
  updateView: vi.fn(),
  deleteView: vi.fn(),
}));

import { queryClient } from "@/main.tsx";
import { updateView } from "@/ee/base/services/base-service";
import { KanbanProperties } from "./kanban-properties";

const property = (id: string, name: string, type: string, isPrimary = false) =>
  ({ id, pageId: "base-1", name, type, position: id, typeOptions: {}, isPrimary }) as unknown as IBaseProperty;

const view = {
  id: "v1",
  pageId: "base-1",
  name: "Board",
  type: "kanban",
  // the table's columns, which the board must not read or write
  config: { visiblePropertyIds: ["owner"], kanban: { propertyIds: ["status"] } },
} as unknown as IBaseView;
const base = {
  id: "base-1",
  properties: [
    property("title", "Title", "text", true),
    property("status", "Status", "select"),
    property("owner", "Owner", "text"),
  ],
  views: [view],
} as unknown as IBase;

function renderKanbanProperties() {
  render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider env="test">
        <KanbanProperties opened onClose={vi.fn()} base={base} view={view} pageId="base-1">
          <button type="button">Open</button>
        </KanbanProperties>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  queryClient.clear();
  queryClient.setQueryData(["bases", "base-1"], base);
  vi.mocked(updateView).mockReset();
  vi.mocked(updateView).mockImplementation(async (input) => ({ ...view, ...input }) as unknown as IBaseView);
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
  vi.unstubAllGlobals();
});

describe("KanbanProperties", () => {
  it("starts from the board's own list, not the table's columns", () => {
    renderKanbanProperties();
    expect(screen.getByText("Card properties")).toBeTruthy();
    // Status is on the card, the table's Owner column is not
    const names = screen.getAllByText(/^(Title|Status|Owner)$/).map((el) => el.textContent);
    expect(names).toEqual(["Title", "Status", "Owner"]);
    expect(screen.getByRole("switch", { name: "Status" })).toBeTruthy();
    expect(
      (screen.getByRole("switch", { name: "Status" }) as HTMLInputElement).checked,
    ).toBe(true);
    expect(
      (screen.getByRole("switch", { name: "Owner" }) as HTMLInputElement).checked,
    ).toBe(false);
  });

  it("writes the picked fields onto the board, leaving the table alone", async () => {
    renderKanbanProperties();
    fireEvent.click(screen.getByText("Owner"));

    await waitFor(() =>
      expect(updateView).toHaveBeenCalledWith({
        viewId: "v1",
        pageId: "base-1",
        config: { kanban: { propertyIds: ["status", "owner"] } },
      }),
    );
    expect(updateView).toHaveBeenCalledTimes(1);
  });
});
