export const AFORO_POSITIONS = [
  ['Inicio', 'Inicio'],
  ['1/3', '1/3 de la línea'],
  ['2/3', '2/3 de la línea'],
  ['Último', 'Último'],
];

export const AFORO_LINES = [
  ['1ª línea', '1ª línea'],
  ['1/3 línea', '1/3 línea'],
  ['2/3 línea', '2/3 línea'],
  ['Última línea', 'Última línea'],
];

export function calculateFlow(volumeCc, timeSeconds) {
  const volume = Number(volumeCc);
  const time = Number(timeSeconds);
  if (!Number.isFinite(volume) || !Number.isFinite(time) || time <= 0) return null;
  return volume / time * 3.6;
}

export function classifyCu(cu) {
  if (!Number.isFinite(Number(cu))) return null;
  const value = Number(cu);
  if (value >= 90) return 'Excelente';
  if (value >= 80) return 'Bueno';
  if (value >= 70) return 'Medio';
  return 'Bajo';
}

export function calculateAforo(measurements) {
  const rows = Array.isArray(measurements) ? measurements : [];
  const invalid = rows.filter(row => Number(row.timeSeconds) === 0 || Number(row.timeSeconds) < 0 || Number(row.volumeCc) < 0);
  const missing = rows.filter(row => row.volumeCc === '' || row.volumeCc == null || row.timeSeconds === '' || row.timeSeconds == null || calculateFlow(row.volumeCc, row.timeSeconds) === null);
  const valid = rows.map((row, index) => ({ ...row, index, flow: calculateFlow(row.volumeCc, row.timeSeconds) })).filter(row => Number.isFinite(row.flow));
  const flows = valid.map(row => row.flow);
  const average = flows.length ? flows.reduce((sum, value) => sum + value, 0) / flows.length : null;
  const sorted = [...flows].sort((a, b) => a - b);
  const q25 = sorted.length >= 4 ? sorted.slice(0, 4).reduce((sum, value) => sum + value, 0) / 4 : null;
  const cu = average && q25 !== null ? q25 / average * 100 : null;
  const lowest = valid.length ? valid.reduce((a, b) => b.flow < a.flow ? b : a) : null;
  const highest = valid.length ? valid.reduce((a, b) => b.flow > a.flow ? b : a) : null;
  return {
    measurements: valid,
    missing,
    invalid,
    complete: rows.length === 16 && missing.length === 0 && invalid.length === 0,
    average,
    q25,
    cu,
    classification: classifyCu(cu),
    lowest,
    highest,
    difference: lowest && highest ? highest.flow - lowest.flow : null,
  };
}
