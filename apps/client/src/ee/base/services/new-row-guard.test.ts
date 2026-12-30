import { beforeEach, describe, expect, it } from "vitest";
import {
  cellsKey,
  clearNewRowGuards,
  forgetNewRow,
  rememberNewRow,
  takeNewRowCells,
} from "./new-row-guard";

const created = (id = "r1", pageId = "base-1", cells: Record<string, unknown> = { status: "todo" }) => ({
  id,
  pageId,
  cells,
});

beforeEach(clearNewRowGuards);

describe("cellsKey", () => {
  it("ignores empty values so a blank field does not read as data", () => {
    expect(cellsKey({ a: null, b: undefined, c: "x" })).toBe(cellsKey({ c: "x" }));
    expect(cellsKey({})).toBe(cellsKey(undefined));
  });

  it("does not depend on the order the server wrote the keys in", () => {
    expect(cellsKey({ a: "1", b: "2" })).toBe(cellsKey({ b: "2", a: "1" }));
  });

  it("tells different values apart", () => {
    expect(cellsKey({ a: "1" })).not.toBe(cellsKey({ a: "2" }));
  });
});

describe("new row guard", () => {
  it("hands back the seeded cells once, then forgets the row", () => {
    const row = created();
    rememberNewRow(row);
    expect(takeNewRowCells("base-1", "r1")).toBe(cellsKey(row.cells));
    expect(takeNewRowCells("base-1", "r1")).toBeUndefined();
  });

  it("keeps rows apart by base", () => {
    rememberNewRow(created("r1", "base-1"));
    rememberNewRow(created("r1", "base-2"));
    expect(takeNewRowCells("base-2", "r1")).toBe(cellsKey({ status: "todo" }));
    expect(takeNewRowCells("base-1", "r1")).toBe(cellsKey({ status: "todo" }));
  });

  it("drops a seed without acting on it", () => {
    rememberNewRow(created());
    forgetNewRow("base-1", "r1");
    expect(takeNewRowCells("base-1", "r1")).toBeUndefined();
  });

  it("has no seed for a row it never saw", () => {
    expect(takeNewRowCells("base-1", "other")).toBeUndefined();
  });
});
