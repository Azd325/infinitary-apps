/**
 * The Mistral models an account of Mistral's own serves on a computer that
 * runs work, read for the level rules that differ by account
 * (`ModelSlots.slotsOf`). Absent for this Mac's own pool, whose accounts the
 * slots read themselves; a pool that names none serves none.
 */
export function managedOf(
  pool: { managedMistral?: ReadonlySet<string> } | undefined,
): ReadonlySet<string> | undefined {
  return pool && (pool.managedMistral ?? new Set());
}
