/** Joins a count to the matching word form, e.g. "1 departure" or "3 departures". */
export function formatCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
