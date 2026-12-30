import { describe, expect, it } from "vitest";
import type { ViewConfig } from "@/ee/base/types/base.types";
import {
  KANBAN_COLUMN_MAX_WIDTH,
  KANBAN_COLUMN_MIN_WIDTH,
  KANBAN_COLUMN_WIDTH,
  clampKanbanColumnWidth,
  resolveKanbanColumnWidth,
  withKanbanColumnWidth,
} from "./kanban-column-width";

const configWith = (columnWidths?: Record<string, number>) =>
  ({ columnWidths }) as ViewConfig;

describe("clampKanbanColumnWidth", () => {
  it("keeps a width between the bounds and rounds it", () => {
    expect(clampKanbanColumnWidth(321.6)).toBe(322);
  });

  it("holds the bounds instead of going past them", () => {
    expect(clampKanbanColumnWidth(20)).toBe(KANBAN_COLUMN_MIN_WIDTH);
    expect(clampKanbanColumnWidth(5000)).toBe(KANBAN_COLUMN_MAX_WIDTH);
  });

  it("falls back to the default for a value that is not a number", () => {
    expect(clampKanbanColumnWidth(Number.NaN)).toBe(KANBAN_COLUMN_WIDTH);
    expect(clampKanbanColumnWidth(Number.POSITIVE_INFINITY)).toBe(
      KANBAN_COLUMN_WIDTH,
    );
  });
});

describe("resolveKanbanColumnWidth", () => {
  it("gives a column nobody resized the default width", () => {
    expect(resolveKanbanColumnWidth(configWith(), "todo")).toBe(
      KANBAN_COLUMN_WIDTH,
    );
    expect(resolveKanbanColumnWidth(undefined, "todo")).toBe(
      KANBAN_COLUMN_WIDTH,
    );
  });

  it("gives a column the width stored for it", () => {
    expect(resolveKanbanColumnWidth(configWith({ todo: 360 }), "todo")).toBe(
      360,
    );
    expect(resolveKanbanColumnWidth(configWith({ todo: 360 }), "done")).toBe(
      KANBAN_COLUMN_WIDTH,
    );
  });

  it("clamps a stored width that sits outside the bounds", () => {
    expect(resolveKanbanColumnWidth(configWith({ todo: 40 }), "todo")).toBe(
      KANBAN_COLUMN_MIN_WIDTH,
    );
    expect(resolveKanbanColumnWidth(configWith({ todo: 9000 }), "todo")).toBe(
      KANBAN_COLUMN_MAX_WIDTH,
    );
  });
});

describe("withKanbanColumnWidth", () => {
  it("stores the width of the column that changed and leaves the others", () => {
    expect(withKanbanColumnWidth(configWith({ done: 340 }), "todo", 400)).toEqual(
      { done: 340, todo: 400 },
    );
  });

  it("stores nothing for a column back at the default width", () => {
    expect(
      withKanbanColumnWidth(configWith({ done: 340, todo: 400 }), "todo", KANBAN_COLUMN_WIDTH),
    ).toEqual({ done: 340 });
  });

  it("stores nothing for a column someone reset", () => {
    expect(
      withKanbanColumnWidth(configWith({ done: 340, todo: 400 }), "todo", null),
    ).toEqual({ done: 340 });
  });

  it("stores a clamped width", () => {
    expect(withKanbanColumnWidth(configWith(), "todo", 12)).toEqual({
      todo: KANBAN_COLUMN_MIN_WIDTH,
    });
  });

  it("leaves the config it was given alone", () => {
    const config = configWith({ todo: 320 });
    withKanbanColumnWidth(config, "todo", 400);
    expect(config.columnWidths).toEqual({ todo: 320 });
  });
});
