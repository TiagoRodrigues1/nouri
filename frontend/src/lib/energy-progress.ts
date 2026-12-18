// The API returns null for both an empty log and a partially known total.
// Only a loaded day with no food entries is known to have zero calories.
export function energyProgress(kcal: number | null | undefined, entryCount: number, goal: number) {
  const consumed = kcal === null && entryCount === 0 ? 0 : kcal;

  if (consumed == null) return null;

  return { consumed, remaining: goal - consumed, share: consumed / goal };
}
