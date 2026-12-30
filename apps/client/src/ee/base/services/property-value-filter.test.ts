import { describe, expect, it } from "vitest";
import type { FilterGroup } from "@/ee/base/types/base.types";
import { NO_VALUE_CHOICE_ID } from "@/ee/base/types/base.types";
import { buildColumnFilter, buildEmptyValueFilter } from "./property-value-filter";

const viewFilter = {
  op: "and",
  children: [{ propertyId: "status", op: "eq", value: "done" }],
} as unknown as FilterGroup;

describe("buildEmptyValueFilter", () => {
  it("asks for the rows that carry no value for the property", () => {
    expect(buildEmptyValueFilter(undefined, "due")).toEqual({
      op: "and",
      children: [{ propertyId: "due", op: "isEmpty" }],
    });
  });

  it("keeps the view's own filter around it", () => {
    expect(buildEmptyValueFilter(viewFilter, "due")).toEqual({
      op: "and",
      children: [viewFilter, { propertyId: "due", op: "isEmpty" }],
    });
  });
});

describe("buildColumnFilter", () => {
  it("turns the no-value column into the empty check", () => {
    expect(buildColumnFilter(undefined, "status", NO_VALUE_CHOICE_ID)).toEqual({
      op: "and",
      children: [{ propertyId: "status", op: "isEmpty" }],
    });
  });

  it("matches the chosen value for a real choice", () => {
    expect(buildColumnFilter(undefined, "status", "todo")).toEqual({
      op: "and",
      children: [{ propertyId: "status", op: "eq", value: "todo" }],
    });
  });

  it("narrows the view filter rather than replacing it", () => {
    const filter = buildColumnFilter(viewFilter, "status", "todo");
    expect(filter).toEqual({
      op: "and",
      children: [viewFilter, { propertyId: "status", op: "eq", value: "todo" }],
    });
  });
});
