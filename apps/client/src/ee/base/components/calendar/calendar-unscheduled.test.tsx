import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IBaseProperty, IBaseRow } from "@/ee/base/types/base.types";

const fixture = vi.hoisted(() => ({ rows: [] as unknown[] }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      key.replace(/{{(\w+)}}/g, (_match, name) => String(values?.[name] ?? "")),
    i18n: { language: "en-US" },
  }),
}));
vi.mock("@/ee/base/queries/base-row-query", () => ({
  useBaseRowsQuery: () => ({
    data: { pages: [{ items: fixture.rows }], pageParams: [null] },
    isSuccess: true,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
  }),
}));

import { CalendarUnscheduled } from "./calendar-unscheduled";

const titleProperty = {
  id: "title",
  pageId: "base-1",
  name: "Title",
  type: "text",
  position: "a0",
  isPrimary: true,
  typeOptions: {},
} as unknown as IBaseProperty;

const row = (id: string, title?: string) =>
  ({
    id,
    pageId: "base-1",
    cells: title === undefined ? {} : { title },
    position: id,
  }) as unknown as IBaseRow;

const onOpenRow = vi.fn();

function renderStrip() {
  render(
    <MantineProvider env="test">
      <CalendarUnscheduled
        pageId="base-1"
        datePropertyId="due"
        viewFilter={undefined}
        titleProperty={titleProperty}
        onOpenRow={onOpenRow}
      />
    </MantineProvider>,
  );
}

beforeEach(() => {
  fixture.rows = [];
  onOpenRow.mockReset();
  // Mantine reads the color scheme through matchMedia, which jsdom lacks.
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(cleanup);

describe("CalendarUnscheduled", () => {
  it("stays out of the way when the date property is filled in everywhere", () => {
    renderStrip();
    expect(screen.queryByText("Unscheduled")).toBeNull();
  });

  it("lists the records the grid cannot plot, with a count", () => {
    fixture.rows = [row("r1", "Draft the notes"), row("r2", "Ship the beta")];
    renderStrip();

    expect(screen.getByText("Unscheduled")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Draft the notes" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ship the beta" })).toBeTruthy();
  });

  it("names a record that has no title but does hold something", () => {
    fixture.rows = [{ ...row("r1"), cells: { note: "pinged Ada" } } as unknown as IBaseRow];
    renderStrip();
    expect(screen.getByRole("button", { name: "Untitled" })).toBeTruthy();
  });

  it("skips a record with nothing in it at all", () => {
    fixture.rows = [row("r1"), row("r2", "Draft the notes")];
    renderStrip();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Untitled" })).toBeNull();
  });

  it("opens the record when one is picked", () => {
    fixture.rows = [row("r1", "Draft the notes")];
    renderStrip();

    fireEvent.click(screen.getByRole("button", { name: "Draft the notes" }));

    expect(onOpenRow).toHaveBeenCalledWith("r1");
  });

  it("stops listing and counts the rest", () => {
    fixture.rows = Array.from({ length: 35 }, (_, index) => row(`r${index}`, `Record ${index}`));
    renderStrip();

    expect(screen.getByText("35")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Record 34" })).toBeNull();
    expect(screen.getByText("+5 more")).toBeTruthy();
  });
});
