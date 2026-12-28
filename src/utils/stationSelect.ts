/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Pure helpers for StationSelect filtering, keyboard navigation, and bounded list scrolling. */

export interface ScrollableListLike {
  scrollTop: number;
  clientHeight: number;
}

export interface ScrollableOptionLike {
  offsetTop: number;
  offsetHeight: number;
  scrollIntoView?: (options?: ScrollIntoViewOptions) => void;
}

export const SAME_STATION_ERROR = 'Origin and destination stations must be different.';

export function areSameStation(origin: string, destination: string): boolean {
  const normalizedOrigin = origin.trim().toLowerCase();
  const normalizedDestination = destination.trim().toLowerCase();
  return Boolean(normalizedOrigin && normalizedDestination && normalizedOrigin === normalizedDestination);
}

export function filterStationOptions(options: readonly string[], query: string): string[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...options];
  return options.filter((station) => station.toLowerCase().includes(normalized));
}

export function nextStationHighlightIndex(
  currentIndex: number,
  key: string,
  optionCount: number
): number | null {
  if (!Number.isInteger(optionCount) || optionCount <= 0) return null;

  switch (key) {
    case 'ArrowDown':
      if (currentIndex < 0 || currentIndex >= optionCount - 1) return 0;
      return currentIndex + 1;
    case 'ArrowUp':
      if (currentIndex <= 0 || currentIndex >= optionCount) return optionCount - 1;
      return currentIndex - 1;
    case 'Home':
      return 0;
    case 'End':
      return optionCount - 1;
    default:
      return null;
  }
}

export function scrollActiveOptionIntoView(
  listEl: ScrollableListLike | null,
  optionEl: ScrollableOptionLike | null
): void {
  if (!optionEl) return;

  if (typeof optionEl.scrollIntoView === 'function') {
    optionEl.scrollIntoView({ block: 'nearest' });
    return;
  }

  if (!listEl) return;
  const optionTop = optionEl.offsetTop;
  const optionBottom = optionTop + optionEl.offsetHeight;
  const viewTop = listEl.scrollTop;
  const viewBottom = viewTop + listEl.clientHeight;

  if (optionTop < viewTop) {
    listEl.scrollTop = optionTop;
  } else if (optionBottom > viewBottom) {
    listEl.scrollTop = optionBottom - listEl.clientHeight;
  }
}
