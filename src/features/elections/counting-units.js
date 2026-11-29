import { CHILE_GEO } from '../../shared/geography.js';
import { OFFICES } from './offices.js';

export function countingUnits(state, office) {
  const scope = OFFICES[office].scope;
  if (scope === 'commune') return Array.from({ length: 8 }, (_, index) => `${state.player.commune} · mesas ${index + 1}`);
  const region = CHILE_GEO[state.player.region];
  const communes = scope === 'district' ? region.districts[state.player.district].communes
    : Object.values(region.districts).flatMap(district => district.communes);
  if (scope !== 'country') return communes.slice(0, 12).map(commune => `${commune} · mesas`);
  return ['Norte · mesas 1', 'Norte · mesas 2', 'Centro · mesas 1', 'Centro · mesas 2',
    'Sur · mesas 1', 'Sur · mesas 2', 'Austral · mesas 1', 'Austral · mesas 2'];
}
