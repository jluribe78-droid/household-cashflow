// M-DCPS 2026–27 elementary and secondary student calendar (board item D-69, pp. 9–10).
const firstSchoolDay = "2026-08-13";
const lastSchoolDay = "2027-06-03";
const dayMs = 86_400_000;
const holidays = [
  ["2026-09-07", "2026-09-07"], ["2026-11-11", "2026-11-11"],
  ["2026-11-23", "2026-11-27"], ["2026-12-21", "2027-01-01"],
  ["2027-01-18", "2027-01-18"], ["2027-02-15", "2027-02-15"],
  ["2027-03-22", "2027-03-26"], ["2027-05-31", "2027-05-31"]
];
const planningDays = new Set([
  "2026-09-21", "2026-11-03", "2026-12-18", "2027-01-15", "2027-03-10", "2027-03-29"
]);
export const schoolEstimatePrefix = "School calendar estimate.";
export const defaultSchoolPay = { lagDays: 7, paidPlanningDays: false };

export function schoolPaycheck(payday, base, config = defaultSchoolPay) {
  if (!Number.isFinite(base) || base < 0 || !payday) return null;
  const end = Date.parse(payday) - config.lagDays * dayMs;
  const start = end - 13 * dayMs;
  const iso = time => new Date(time).toISOString().slice(0, 10);
  if (!Number.isFinite(start) || iso(start) < firstSchoolDay || iso(end) > lastSchoolDay) return null;
  let worked = 0;
  for (let time = start; time <= end; time += dayMs) {
    const date = iso(time), day = new Date(time).getUTCDay();
    if (day === 0 || day === 6 || holidays.some(([from, through]) => from <= date && date <= through)) continue;
    if (config.paidPlanningDays || !planningDays.has(date)) worked++;
  }
  return {
    amount: Math.round(base * worked * 10) / 100,
    note: schoolEstimatePrefix + " " + worked + " of 10 weekdays counted (" + iso(start) + " to " + iso(end) +
      "). Assumes the pay period ends " + config.lagDays + " days before payday and planning days are " +
      (config.paidPlanningDays ? "paid." : "unpaid.")
  };
}
