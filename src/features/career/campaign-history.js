import { CHILE_GEO } from '../../shared/geography.js';
import { OFFICES, officeTerritory } from '../elections/offices.js';

const keyFor = (state, race) => `${state.player.name}/${race.year}/${race.office}`;
export function recordCampaignHistory(state, race, result, field) {
  const id = keyFor(state, race);
  let entry = state.campaignHistory.find(row => row.id === id);
  if (!entry) {
    entry = { id, year: race.year, week: state.week, name: state.player.name, office: race.office,
      territory: officeTerritory(OFFICES[race.office], state.player, CHILE_GEO) || state.player.commune, party: state.player.partyName, status: 'candidate', won: null, votes: null, total: null, share: null,
      received: 0, spent: 0, summary: 'Candidatura inscrita.', legacy: false };
    state.campaignHistory.unshift(entry);
    state.campaignHistory.length = Math.min(200, state.campaignHistory.length);
  }
  Object.assign(entry, { week: state.week, received: race.campaignReceived ?? 0, spent: race.campaignSpent ?? 0 });
  if (result) {
    entry.status = result.pending ? 'pending' : result.runoff !== undefined ? 'runoff' : result.won ? 'elected' : 'lost';
    entry.won = result.pending || result.runoff !== undefined ? null : result.won;
    entry.summary = result.summary;
    entry.votes = field.votes;
    entry.total = field.total;
    entry.share = field.total ? field.votes / field.total * 100 : 0;
  }
  return entry;
}

export function recoverCampaignHistory(state) {
  for (const entry of state.career.filter(item => item.type === 'Elección')) {
    if (typeof entry.title !== 'string' || typeof entry.date !== 'string' || typeof entry.name !== 'string') continue;
    const date = /Semana (\d+), (\d+)/.exec(entry.date);
    const office = Object.entries(OFFICES).find(([, config]) => entry.title.split('\n')[0].includes(config.name))?.[0];
    if (!date || !office || !/Candidatura (electa|no electa)/.test(entry.title)) continue;
    const year = Number(date[2]);
    const id = `${entry.name}/${year}/${office}`;
    if (state.campaignHistory.some(row => row.id === id)) continue;
    const match = /Votos personales: ([\d.]+)|([\d.]+) votos personales|Primera votación: ([\d.]+) votos/.exec(entry.title);
    const votes = match ? Number((match[1] || match[2] || match[3]).replaceAll('.', '')) : null;
    const won = entry.title.startsWith('Candidatura electa');
    state.campaignHistory.push({ id, year, week: Number(date[1]), name: entry.name, office, territory: 'Territorio no registrado', party: 'Partido no registrado',
      status: won ? 'elected' : 'lost', won, votes, total: null, share: null, received: 0, spent: 0, summary: entry.title, legacy: true });
  }
  state.campaignHistory = state.campaignHistory.slice(0, 200);
}

export function validateCampaignHistory(state) {
  const rows = state.campaignHistory;
  if (rows.length > 200 || new Set(rows.map(row => row?.id)).size !== rows.length || !rows.every(row => row &&
      ['id','name','territory','party','summary'].every(key => typeof row[key] === 'string') && Object.hasOwn(OFFICES, row.office) &&
      Number.isInteger(row.year) && row.year >= 1900 && row.year <= state.year && Number.isInteger(row.week) && row.week >= 1 && row.week <= 52 &&
      (row.year !== state.year || row.week <= state.week) && ['candidate','runoff','pending','elected','lost'].includes(row.status) &&
      (row.won === null || typeof row.won === 'boolean') && typeof row.legacy === 'boolean' &&
      [row.votes, row.total].every(n => n === null || Number.isSafeInteger(n) && n >= 0) &&
      (row.share === null || Number.isFinite(row.share) && row.share >= 0 && row.share <= 100) &&
      [row.received, row.spent].every(n => Number.isSafeInteger(n) && n >= 0))) throw new Error('Historial electoral inválido');
}
