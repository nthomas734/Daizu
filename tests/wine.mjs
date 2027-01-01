import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wineBoardLabel } from '../lib/wine.ts';

const wine = (name, note) => ({ name, note, board_name: name.toUpperCase(), kind: 'wine', qty: 1 });

test('The original wines have distinct type labels within the 15 printable flaps', () => {
  const examples = [
    ['Barrelhouse', '2024 California Chardonnay · bourbon barrel aged', 'CHARDONNAY'],
    ['NUXY Impulse', '2023 Cabernet Sauvignon · Red Hills Lake County', 'CAB SAUVIGNON'],
    ['Revello Langhe', '2025 Carlo Revello & Figli · Langhe Nebbiolo DOC', 'LANGHE NEBBIOLO'],
    ['Tuli Pinot Noir', '2024 Tuli · Sonoma County', 'PINOT NOIR'],
    ['Bishop Pine', '2025 Bishop Pine Vineyards Buttery Chardonnay · California', 'BUTTERY CHARD'],
    ['Rocca Felice', '2024 Nebbiolo d’Alba DOC · Famiglia Lanzavecchia', "NEBBIOLO D'ALBA"],
    ['Conuvio', 'Pinot Grigio · Valdadige DOC', 'PINOT GRIGIO'],
    ['Kindzmarauli', '2022 semi-sweet red · Kakheti, Georgia', 'SEMI-SWEET RED'],
  ];
  const seen = new Set();
  for (const [name, note, expected] of examples) {
    const label = wineBoardLabel(Object.freeze(wine(name, note)));
    assert.equal(label, expected);
    assert.match(label, /^[A-Z '-]{1,15}$/);
    seen.add(label);
  }
  assert.equal(seen.size, examples.length);
});

test('Preserve host labels, new bottles, other vintages of a different type, and beer', () => {
  const original = wine('Barrelhouse', 'California Chardonnay');
  for (const pour of [
    { ...original, board_name: 'OAKED CHARD' },
    wine('Barrelhouse', 'California red'),
    wine('Barrelhouse', null),
    wine('Malbec', 'Mendoza'),
    { ...original, kind: 'beer' },
  ]) assert.equal(wineBoardLabel(pour), pour.board_name);
});
