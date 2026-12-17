import { entryForecast } from "../v2-d/entry-forecast.mjs?release=1.9.5";

// Explain the ledger's existing movement balances. Never build a second balance
// calculation from displayed rows, filtered results, or category totals.
export function cashShortfalls(period, currency, forecast = entryForecast(period, currency)) {
  const points = [...forecast.movementBalances];
  return points.flatMap(([movement, point], index) => {
    if (!(movement.delta < 0 && point.value !== null && point.value < 0)) return [];
    return [{ currency, movement, point, index, points,
      before: index ? points[index - 1][1].value : period.opening,
      opening: period.opening, incomplete: forecast.incomplete }];
  });
}
