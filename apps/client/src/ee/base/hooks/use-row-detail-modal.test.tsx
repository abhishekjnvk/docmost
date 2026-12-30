import { act, render } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useRowDetailModal } from "./use-row-detail-modal";

let state: ReturnType<typeof useRowDetailModal> | null = null;
let search = "";

function Probe({ baseId }: { baseId: string }) {
  state = useRowDetailModal(baseId);
  search = useLocation().search;
  return null;
}

const renderAt = (url: string, baseId = "baseA") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Probe baseId={baseId} />
    </MemoryRouter>,
  );

describe("useRowDetailModal", () => {
  it("opens a row of this base", () => {
    renderAt("/s/eng/p/base-a?row=r1&rowBase=baseA");
    expect(state?.openRowId).toBe("r1");
    expect(state?.relatedRow).toBeNull();
  });

  it("hands a row of another base to the related record modal", () => {
    renderAt("/s/eng/p/base-a?row=r1&rowBase=baseB");
    // the page's own modal stays closed so only one record is open
    expect(state?.openRowId).toBeNull();
    expect(state?.relatedRow).toEqual({ baseId: "baseB", rowId: "r1" });
  });

  it("ignores a row param that names no base", () => {
    renderAt("/s/eng/p/base-a?row=r1");
    expect(state?.openRowId).toBeNull();
    expect(state?.relatedRow).toBeNull();
  });

  it("closes whichever record is open", () => {
    renderAt("/s/eng/p/base-a?row=r1&rowBase=baseB");
    act(() => state?.closeRow());
    expect(search).toBe("");
  });
});
