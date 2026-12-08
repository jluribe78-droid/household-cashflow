export function calendarWeeks(month) {
  const [year, number] = month.split("-").map(Number);
  const offset = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - offset + 1;
      return day < 1 || day > days ? null : month + "-" + String(day).padStart(2, "0");
    })
  );
}

export function entryStatus(amount, posted, due, planned, today, closed) {
  if (amount != null && posted) return "Cleared";
  return !closed && amount == null && due && due < today && planned > 0 ? "Past due" : "Pending";
}
