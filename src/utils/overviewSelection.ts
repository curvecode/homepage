export interface OverviewCandidate {
  id: string;
  published?: boolean;
  showOnOverview?: boolean;
}

export function pickOverviewItems<T extends OverviewCandidate>(
  items: T[],
  defaultLimit: number,
): T[] {
  const publishedItems = items.filter((item) => item.published !== false);
  const hasExplicitSelection = publishedItems.some(
    (item) => typeof item.showOnOverview === 'boolean',
  );
  if (hasExplicitSelection) {
    return publishedItems.filter((item) => item.showOnOverview === true);
  }
  return publishedItems.slice(0, defaultLimit);
}

export function getOverviewDisplayState<T extends OverviewCandidate>(
  item: T,
  allItems: T[],
  defaultLimit: number,
): { visible: boolean; isExplicit: boolean } {
  const isExplicit = typeof item.showOnOverview === 'boolean';
  if (item.published === false) {
    return { visible: false, isExplicit };
  }
  const publishedItems = allItems.filter((entry) => entry.published !== false);
  const anyExplicit = publishedItems.some(
    (entry) => typeof entry.showOnOverview === 'boolean',
  );
  if (anyExplicit) {
    return { visible: item.showOnOverview === true, isExplicit };
  }
  const index = publishedItems.findIndex((entry) => entry.id === item.id);
  return {
    visible: index >= 0 && index < defaultLimit,
    isExplicit: false,
  };
}
