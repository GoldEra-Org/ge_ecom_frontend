import type { PriceHistory } from "./types";

type Point = PriceHistory["points"][number];

/**
 * The chart's points as table rows (PG-02): the last logged price of each Cairo day, newest first.
 * The backend closes every history with a point for "now", so a quiet period still draws a flat line;
 * it repeats the price of the point before it and is no publish, so it is no row (before this, a
 * "today" row repeated a ten-day-old price).
 */
export function historyRows(points: Point[]): Point[] {
  const last = points[points.length - 1];
  const before = points[points.length - 2];
  const real = last && before && last.buyPiastres === before.buyPiastres && last.sellPiastres === before.sellPiastres ? points.slice(0, -1) : points;
  const byDay = new Map<string, Point>();
  for (const point of real) {
    if (point.buyPiastres <= 0) continue;
    const day = new Date(point.at).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
    byDay.set(day, point);
  }
  return [...byDay.values()].reverse();
}
