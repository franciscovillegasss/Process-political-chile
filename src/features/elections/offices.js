export const registrationWeek = 8;

export const OFFICES = {
  concejal: { name: 'Concejal', age: 18, cycle: 0, scope: 'commune', seats: 6, scale: 1 },
  alcalde: { name: 'Alcaldía', age: 18, cycle: 0, scope: 'commune', scale: 1.7 },
  core: { name: 'Consejería regional (CORE)', age: 18, cycle: 0, scope: 'province', seats: 5, scale: 1.4 },
  gobernador: { name: 'Gobernación regional', age: 18, cycle: 0, scope: 'region', threshold: 0.4, scale: 2.4 },
  diputado: { name: 'Diputación', age: 21, cycle: 1, scope: 'district', seats: 5, scale: 1.8 },
  senador: { name: 'Senaduría', age: 35, cycle: 1, scope: 'region', seats: 5, scale: 2.5 },
  presidente: { name: 'Presidencia de la República', age: 35, cycle: 1, scope: 'country', threshold: 0.5, scale: 3.3 },
};

export function cycleOffices(year, region) {
  return Object.entries(OFFICES).filter(([id, office]) =>
    year % 4 === office.cycle &&
    (id !== 'senador' || (region === 'valpo' && year % 8 === 1) || (region === 'rm' && year % 8 === 5)));
}

export function electionWeek(year) {
  if (year % 4 === 0) return 44;
  if (year % 4 === 1) return 46;
  return null;
}

export function officeTerritory(office, player, geography) {
  const region = geography[player.region];
  return {
    commune: player.commune,
    province: region?.provinces && Object.keys(region.provinces).find(name => region.provinces[name].includes(player.commune)) || (player.region === 'rm' ? 'Santiago' : null),
    district: player.district,
    region: region?.name,
    country: 'Chile',
  }[office.scope];
}
