export const PARTY_POSITIONS = {
  PC: [-1.9, -0.15], FA: [-1.45, -1.2], PS: [-1.15, -0.55], PPD: [-0.65, -0.65],
  DC: [-0.4, 0.1], DEM: [0.2, 0.3], AMARILLOS: [0.2, 0.1], EVOPOLI: [1.1, -0.65],
  RN: [1, 0.65], UDI: [1.45, 1.25], PREP: [1.55, 1.85], PSC: [0.65, 1.3],
  PNL: [1.95, 1.25], PDG: [0.2, 0.45],
};

export function partyPosition(id, custom) {
  if (id === 'CUSTOM' && custom) return { economy: custom.economy, authority: custom.authority };
  const [economy, authority] = PARTY_POSITIONS[id] ?? [0, 0];
  return { economy, authority };
}
