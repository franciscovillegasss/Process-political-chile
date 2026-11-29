export const BROADCAST_MS = 60_000;
const DEFAULT_UNITS = Array.from({ length: 12 }, (_, index) => `Mesas ${index + 1}`);

function batchWeight(name, batch) {
  let hash = 2166136261;
  for (const char of `${name}/${batch}`) hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  return 0.4 + (hash % 1000) / 625;
}

export function tallyFrame(candidates, elapsed, units = DEFAULT_UNITS) {
  const batches = units.length;
  const unitRows = units.map(name => ({ name, votes: 0, counted: 0 }));
  const fraction = Math.max(0, Math.min(1, elapsed / BROADCAST_MS));
  const completed = Math.floor(fraction * batches);
  const partial = fraction * batches - completed;
  const rows = candidates.map(candidate => {
    const weights = Array.from({ length: batches }, (_, batch) => batchWeight(candidate.name, units[batch]));
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let cumulative = 0;
    let previous = 0;
    weights.forEach((weight, index) => {
      const baseWeight = cumulative;
      cumulative += weight;
      const completeCount = index === batches - 1 ? candidate.votes : Math.floor(candidate.votes * cumulative / totalWeight);
      const partialCount = Math.floor(candidate.votes * (baseWeight + weight * partial) / totalWeight) - previous;
      unitRows[index].votes += completeCount - previous;
      unitRows[index].counted += index < completed ? completeCount - previous : index === completed ? partialCount : 0;
      previous = completeCount;
    });
    const countedWeight = weights.slice(0, completed).reduce((sum, weight) => sum + weight, 0) +
      (weights[completed] ?? 0) * partial;
    return { ...candidate, counted: fraction === 1 ? candidate.votes : Math.floor(candidate.votes * countedWeight / totalWeight) };
  }).sort((a, b) => b.counted - a.counted || a.name.localeCompare(b.name));
  const total = rows.reduce((sum, row) => sum + row.counted, 0);
  const expected = candidates.reduce((sum, row) => sum + row.votes, 0);
  return { total, units: unitRows, progress: expected ? total / expected : fraction, rows: rows.map(row => ({
    ...row, share: total ? row.counted / total : 0,
  })) };
}
