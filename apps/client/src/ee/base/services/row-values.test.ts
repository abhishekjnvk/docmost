import { describe, expect, it } from "vitest";
import { isEmptyCellValue, rowHasValues } from "./row-values";

describe("isEmptyCellValue", () => {
  it("treats an absent value and a blank string as nothing", () => {
    expect(isEmptyCellValue(null)).toBe(true);
    expect(isEmptyCellValue(undefined)).toBe(true);
    expect(isEmptyCellValue("")).toBe(true);
    expect(isEmptyCellValue("   ")).toBe(true);
  });

  it("treats an empty list as nothing", () => {
    expect(isEmptyCellValue([])).toBe(true);
  });

  it("keeps real values", () => {
    expect(isEmptyCellValue("Launch")).toBe(false);
    expect(isEmptyCellValue(0)).toBe(false);
    expect(isEmptyCellValue(false)).toBe(false);
    expect(isEmptyCellValue(["todo"])).toBe(false);
    expect(isEmptyCellValue({ start: "2026-12-01" })).toBe(false);
  });
});

describe("rowHasValues", () => {
  it("gives a fresh row nothing to draw", () => {
    expect(rowHasValues({ cells: {} })).toBe(false);
    expect(rowHasValues(undefined)).toBe(false);
  });

  it("does not count cleared fields as data", () => {
    expect(rowHasValues({ cells: { title: "", status: null, tags: [] } })).toBe(false);
  });

  it("counts a title on its own", () => {
    expect(rowHasValues({ cells: { title: "Launch" } })).toBe(true);
  });

  it("counts any other field, even with no title", () => {
    expect(rowHasValues({ cells: { status: "todo" } })).toBe(true);
  });
});
