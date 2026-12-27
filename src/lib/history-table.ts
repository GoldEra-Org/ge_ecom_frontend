import type { PriceHistory } from "./types";

type Point = PriceHistory["points"][number];

/** The points without the closing "now" point the backend adds, which repeats the price before it. */
export function withoutClosingPoint(points: Point[]): Point[] {
  const last = points[points.length - 1];
  const before = points[points.length - 2];
  return last && before && last.buyPiastres === before.buyPiastres && last.sellPiastres === before.sellPiastres ? points.slice(0, -1) : points;
}

/**
 * The chart's points as table rows (PG-02): the last logged price of each Cairo day, newest first.
 * The backend closes every history with a point for "now", so a quiet period still draws a flat line;
 * it repeats the price of the point before it and is no publish, so it is no row (before this, a
 * "today" row repeated a ten-day-old price).
 */
export function historyRows(points: Point[]): Point[] {
  const real = withoutClosingPoint(points);
  const byDay = new Map<string, Point>();
  for (const point of real) {
    if (point.buyPiastres <= 0) continue;
    const day = new Date(point.at).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
    byDay.set(day, point);
  }
  return [...byDay.values()].reverse();
}

/**
 * The change since the last update, in percent with two decimals: the buy price now against the last
 * different price the history logged (a publish that left the price as it was is no update). null with
 * nothing to compare, so a page shows a dash rather than a made-up 0%. For a metal whose board carries
 * no such figure (silver).
 */
export function changeSinceUpdate(points: Point[], currentBuyPiastres: number): number | null {
  const real = withoutClosingPoint(points);
  for (let i = real.length - 1; i >= 0; i -= 1) {
    const before = real[i].buyPiastres;
    if (before > 0 && before !== currentBuyPiastres) return Math.round(((currentBuyPiastres - before) / before) * 10000) / 100;
  }
  return null;
}
