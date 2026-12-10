import type { CurrencyFormatOptions } from './vnCurrency';

export interface HistoryEntry {
  id: string;
  rawInput: string;
  formattedNumber: string;
  displayUnit: string;
  outputText: string;
  presetLabel: string;
  createdAt: number;
  options: CurrencyFormatOptions;
}

const STORAGE_KEY = 'moneytext_history_v1';
const LEGACY_STORAGE_KEY = 'chu_tien_vnd_history_v1';
const MAX_HISTORY_ITEMS = 40;

export function loadHistory(): HistoryEntry[] {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function addHistoryEntry(
  current: HistoryEntry[],
  entry: Omit<HistoryEntry, 'id' | 'createdAt'>
): HistoryEntry[] {
  // Deduplicate if identical outputText and rawInput is already at the top
  if (
    current.length > 0 &&
    current[0].rawInput === entry.rawInput &&
    current[0].outputText === entry.outputText
  ) {
    return current;
  }

  const next: HistoryEntry[] = [
    {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    },
    ...current.filter(
      (item) =>
        !(item.rawInput === entry.rawInput && item.outputText === entry.outputText)
    ),
  ].slice(0, MAX_HISTORY_ITEMS);

  saveHistory(next);
  return next;
}
