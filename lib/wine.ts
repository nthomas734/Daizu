import type { Pour } from './menu';

// The original list used producer names for the 15 printable cells. Only
// relabel a known bottle when its description confirms the type. Keep new
// menu names and any explicitly edited labels as supplied by the host.
const originalWines = new Map<string, [RegExp, string]>([
  ['BARRELHOUSE', [/\bchardonnay\b/i, 'CHARDONNAY']],
  ['NUXY IMPULSE', [/\bcabernet sauvignon\b/i, 'CAB SAUVIGNON']],
  ['REVELLO LANGHE', [/\blanghe nebbiolo\b/i, 'LANGHE NEBBIOLO']],
  ['TULI PINOT NOIR', [/\bpinot noir\b/i, 'PINOT NOIR']],
  ['BISHOP PINE', [/\bbuttery chardonnay\b/i, 'BUTTERY CHARD']],
  ['ROCCA FELICE', [/\bnebbiolo d['’]alba\b/i, "NEBBIOLO D'ALBA"]],
  ['CONUVIO', [/\bpinot grigio\b/i, 'PINOT GRIGIO']],
  ['KINDZMARAULI', [/\bsemi-sweet red\b/i, 'SEMI-SWEET RED']],
]);

export function wineBoardLabel(pour: Pour): string {
  const { kind, name, note, board_name } = pour;
  if (kind !== 'wine' || name.toUpperCase() !== board_name) return board_name;
  const entry = originalWines.get(board_name);
  return entry && entry[0].test(name + ' ' + (note ?? '')) ? entry[1] : board_name;
}
