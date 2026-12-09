export const isCashOutflow = movement => ["expense", "out", "card-payment"].includes(movement.type);

export function cashDelta(movement, amount) {
  if (amount === null) return null;
  return isCashOutflow(movement) ? (movement.cardCharge ?? 0) - amount : amount;
}
