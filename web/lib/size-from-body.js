import { SIZE_CHART } from './support';

export function toCm(value, unit) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return unit === 'in' ? n * 2.54 : n;
}

export function toKg(value, unit) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return unit === 'lb' ? n * 0.453592 : n;
}

export function estimateChestInches(heightCm, weightKg) {
  const chestCm = 0.52 * heightCm + 0.32 * weightKg - 18;
  return chestCm / 2.54;
}

const SHAPE = {
  chest: { slimmer: -1.2, average: 0, broader: 1.4 },
  stomach: { flatter: -0.4, average: 0, rounder: 0.9 },
  shoulders: { narrower: -0.3, average: 0, broader: 0.8 },
};

const FIT = { close: -1, designed: 0, relaxed: 2 };

function chartIndex(size) {
  return SIZE_CHART.findIndex((row) => row[0] === size);
}

function pickSize(target) {
  return SIZE_CHART.find((row) => target <= row[1]) || SIZE_CHART[SIZE_CHART.length - 1];
}

function fitWord(delta, snug, roomy) {
  if (delta <= -0.7) return snug;
  if (delta >= 0.7) return roomy;
  return 'Ideal';
}

export function fitForSize(size, chest, fit = 'designed') {
  const row = SIZE_CHART.find((item) => item[0] === size) || SIZE_CHART[0];
  const ease = row[1] - chest;
  const lengthEase = fit === 'relaxed' ? 0.8 : fit === 'close' ? -0.4 : 0.3;
  return {
    size: row[0],
    chartChest: row[1],
    bars: [
      ['Chest', fitWord(ease - 1.4, 'Snug', 'Roomy')],
      ['Waist', fitWord(ease - 1.8, 'Snug', 'Roomy')],
      ['Shoulders', fitWord(ease - 1.6, 'Snug', 'Roomy')],
      ['Length', fitWord(lengthEase + (ease - 2) * 0.15, 'Shorter', 'Longer')],
    ],
  };
}

function matchPercent(target, row, index) {
  const low = index === 0 ? row[1] - 3 : SIZE_CHART[index - 1][1];
  const mid = (low + row[1]) / 2;
  const dist = Math.abs(target - mid);
  return Math.max(68, Math.min(96, Math.round(94 - dist * 7)));
}

export function adviseSize({
  heightCm,
  weightKg,
  chest = 'average',
  stomach = 'average',
  shoulders = 'average',
  fit = 'designed',
  style = 'varsity',
} = {}) {
  if (heightCm < 120 || heightCm > 220 || weightKg < 30 || weightKg > 200) {
    return { error: 'Enter a height between 120–220 cm and a weight between 30–200 kg.' };
  }

  const baseChest = estimateChestInches(heightCm, weightKg);
  const shapeChest = baseChest
    + (SHAPE.chest[chest] ?? 0)
    + (SHAPE.stomach[stomach] ?? 0)
    + (SHAPE.shoulders[shoulders] ?? 0);
  const target = shapeChest + (FIT[fit] ?? 0);
  const rec = pickSize(target);
  const index = chartIndex(rec[0]);
  const next = SIZE_CHART[index + 1] || null;
  const prev = SIZE_CHART[index - 1] || null;
  const tooBig = target > SIZE_CHART[SIZE_CHART.length - 1][1] + 2;
  const between = Boolean(next && rec[1] - target <= 0.8);
  const ease = rec[1] - shapeChest;
  const lengthEase = fit === 'relaxed' ? 0.8 : fit === 'close' ? -0.4 : 0.3;
  const styleNote = style === 'puffer'
    ? 'Puffers are cut with room for a layer.'
    : style === 'bomber'
      ? 'Bombers sit at the waist and work over a light layer.'
      : style === 'denim'
        ? 'Denim jackets end at the hip.'
        : 'Varsity jackets have a classic, slightly boxy fit.';

  const fitNote = fit === 'close'
    ? `Sized for a closer line? ${rec[0]} follows the body more closely.`
    : fit === 'relaxed'
      ? `Sized for ease. Prefer a cleaner line? ${prev ? prev[0] : rec[0]} sits closer.`
      : `Sized as designed. The silhouette stays as intended.`;

  return {
    size: rec[0],
    chest: Math.round(shapeChest * 10) / 10,
    target: Math.round(target * 10) / 10,
    chartChest: rec[1],
    shoulder: rec[2],
    sleeve: rec[3],
    length: rec[4],
    tooBig,
    between,
    nextSize: between ? next[0] : null,
    match: matchPercent(target, rec, index),
    scale: SIZE_CHART.map((row) => row[0]),
    bars: [
      ['Chest', fitWord(ease - 1.4, 'Snug', 'Roomy')],
      ['Waist', fitWord((SHAPE.stomach[stomach] ?? 0) + (FIT[fit] ?? 0) - 0.4, 'Snug', 'Roomy')],
      ['Shoulders', fitWord((SHAPE.shoulders[shoulders] ?? 0) * -1 + (FIT[fit] ?? 0) * 0.4, 'Snug', 'Roomy')],
      ['Length', fitWord(lengthEase, 'Shorter', 'Longer')],
    ],
    note: `${fitNote} ${styleNote}`,
  };
}

export function recommendSize(heightCm, weightKg) {
  const result = adviseSize({ heightCm, weightKg });
  if (result.error) return result;
  return {
    size: result.size,
    chest: result.chest,
    chartChest: result.chartChest,
    length: result.length,
    sleeve: result.sleeve,
    tooBig: result.tooBig,
  };
}
