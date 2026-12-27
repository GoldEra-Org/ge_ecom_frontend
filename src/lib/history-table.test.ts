import { describe, expect, it } from "vitest";
import { changeSinceUpdate, historyRows } from "./history-table";

const point = (at: string, buy: number, sell = buy - 4000) => ({ at, buyPiastres: buy, sellPiastres: sell });

describe("the price history table", () => {
  it("gives the last logged price of each Cairo day, newest first", () => {
    const rows = historyRows([point("2026-12-01T08:00:00Z", 590000), point("2026-12-01T12:00:00Z", 592000), point("2026-12-03T09:46:00Z", 600000), point("2026-12-03T10:00:00Z", 601000)]);
    expect(rows.map((r) => r.buyPiastres)).toEqual([601000, 592000]);
  });

  it("leaves out the closing point the backend adds for now: a quiet ten days is no row", () => {
    const rows = historyRows([point("2026-11-20T00:00:00Z", 590000), point("2026-12-03T09:46:00Z", 600000), point("2026-12-13T10:00:00Z", 600000)]);
    expect(rows.map((r) => r.at)).toEqual(["2026-12-03T09:46:00Z", "2026-11-20T00:00:00Z"]);
  });

  it("keeps a last point that is a real publish at a new price", () => {
    const rows = historyRows([point("2026-12-03T09:46:00Z", 600000), point("2026-12-13T10:00:00Z", 610000)]);
    expect(rows.map((r) => r.buyPiastres)).toEqual([610000, 600000]);
  });

  it("with only the closing point there is nothing to compare, so it stays", () => {
    expect(historyRows([point("2026-12-13T10:00:00Z", 600000)])).toHaveLength(1);
    expect(historyRows([])).toEqual([]);
  });

  it("skips points with no price", () => {
    expect(historyRows([point("2026-12-01T08:00:00Z", 0), point("2026-12-02T08:00:00Z", 590000)]).map((r) => r.buyPiastres)).toEqual([590000]);
  });
});

describe("the change since the last update", () => {
  it("compares with the last different price, in percent with two decimals", () => {
    const points = [point("2026-12-01T08:00:00Z", 8000), point("2026-12-10T09:00:00Z", 8200), point("2026-12-13T10:00:00Z", 8200)];
    expect(changeSinceUpdate(points, 8200)).toBe(2.5);
    expect(changeSinceUpdate(points, 8000)).toBe(-2.44);
  });

  it("is not fooled by the closing point of now, nor by a publish that changed nothing", () => {
    const points = [point("2026-12-01T08:00:00Z", 7900), point("2026-12-05T09:00:00Z", 8000), point("2026-12-06T09:00:00Z", 8000), point("2026-12-13T10:00:00Z", 8000)];
    expect(changeSinceUpdate(points, 8000)).toBe(1.27);
  });

  it("is null with nothing to compare, never a made-up 0%", () => {
    expect(changeSinceUpdate([], 8000)).toBeNull();
    expect(changeSinceUpdate([point("2026-12-13T10:00:00Z", 8000)], 8000)).toBeNull();
    expect(changeSinceUpdate([point("2026-12-01T08:00:00Z", 8000), point("2026-12-13T10:00:00Z", 8000)], 8000)).toBeNull();
  });
});
