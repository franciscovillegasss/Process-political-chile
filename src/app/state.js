import { recordMoney } from '../features/campaign/ledger.js';
import { initialCampaign } from '../features/campaign/rules.js';
import { newRoster } from '../features/career/rules.js';
import { warn } from '../shared/dom.js';

const initialState = () => ({
  schemaVersion: 1,
  profile: 'classic',
  agendaPlan: 'none',
  delegation: { spendingLimit: 200_000, reserve: 500_000, pauseEvents: true, lastReport: '', mode: 'fixed', ad: 'radio', adBudget: 100_000, adPolicy: 'auto', activity: 'puerta_a_puerta', every: 1, lastRun: -1, stopOnFunds: true },
  careerOptions: { successorStyle: 'territorial', goal: 'local', achieved: [] },
  metricsHistory: [],
  finance: { sequence: 0, entries: [] },
  campaignHistory: [],
  career: [],
  governmentResults: [],
  world: null,
  lastBroadcast: null,
  society: null,
  electoralLegacy: { lastTick: -1, territories: [] },
  policyEffects: { sequence: 0, lastTick: -1, projects: [], history: [] },
  opposition: { lastTick: -1, mission: null, history: [], lastActions: { audit: -100, alternative: -100, organize: -100, specialize: -100 }, specialties: [] },
  electoralRules: { compulsory: false, revision: 0, changedAt: 0 },
  newsroom: { automatic: true, lastShown: -1, pending: [], history: [] },
  events: { seed: 0, lastChecked: -1, active: null, history: [], lastCreated: -100 },
  organization: { challenge: null, lockedUntil: 0, sequence: 0, affiliation: '', directorUntil: 0, balance: 0, weeklyLimit: 300_000, lastTick: -1, lastScout: -100, wins: 0, losses: 0, members: [], races: [], log: [], report: '' },
  party: { custom: null, loyalty: 50, influence: 0, successfulAllies: 0, lastMeeting: -100, lastFaction: -100, endorsementYear: 0, endorsementOffice: '', coalitions: [], backed: [], primaries: [] },
  publicServices: [],
  promises: [],
  roster: newRoster(2024),
  mandate: null,
  campaign: initialCampaign(),
  macroTrend: { inflation: 0, gdpGrowth: 0, unemployment: 0, victimizationRate: 0 },
  localElection: null,
  territories: [],
  localManagement: null,
  week: 1,
  year: 2024,
  month: 'Enero',
  volunteers: 120,
  player: {
    name: 'Gabriel Silva',
    age: 25,
    profession: 'Abogado/a Constitucionalista',
    region: 'rm',
    district: 'Distrito 8',
    commune: 'Maipú',
    currentOffice: 'Ciudadano sin Cargo',
    officeId: '',
    officeEndYear: 0,
    partyId: 'IND',
    partyName: 'Independiente Fuera de Pacto',
    faction: 'Ciudadano Independiente',
    attributes: {
      oratory: 60,
      charisma: 55,
      negotiation: 50,
      management: 55
    },
    baseHours: 100,
    hours: 100,
    maxHours: 100,
    funds: 10000000,
    personalFunds: 2000000,
    personalEarned: 0,
    workContract: false,
    lastProfessional: -1,
    lastTalk: -100,
    lastContractWeek: -1,
    campaignReserve: 0,
    lastOfficeGrant: -1,
    politicalPoints: 25,
    nameRecognition: 25.0,
    approval: 52.0,
    corePolicies: ['p1', 'p4', 'p9'],
    platformPolicies: [],
    activePactId: null,
    hiredStaffIds: []
  },
  socialTension: 35,
  macroMetrics: {
    inflation: 3.8,
    gdpGrowth: 2.3,
    unemployment: 8.5,
    victimizationRate: 58.0
  },
  congress: {
    activeChamber: 'diputados',
    lower: { ofic: 38, cv: 32, rep: 18, cent: 12 },
    upper: { ofic: 36, cv: 34, rep: 16, cent: 14 },
  },
  legislativeHistory: [
    { number: 'Archivo A1', title: 'Ley Marco de Ciberseguridad e Infraestructura Crítica', date: 'Enero 2024', type: 'Simple', quorum: '88 / 155', yes: 88, no: 52, abs: 15, area: 'crime', impact: 'Victimización -3.2%, Certeza jurídica +1.5%' },
    { number: 'Archivo A2', title: 'Ley de Alivio Tributario y Fomento a las PyMEs', date: 'Marzo 2024', type: 'Simple', quorum: '94 / 155', yes: 94, no: 41, abs: 20, area: 'taxes', impact: 'Crecimiento PIB +0.4%, Empleo formal +1.2%' }
  ],
  newsFeed: [
    { date: 'Semana 1, 2024', source: 'Crónica de la simulación', title: 'Comienza el calendario electoral simulado.' }
  ],
});
let GAME_STATE = initialState();

function pay({ hours = 0, funds = 0, points = 0, label = 'Actividad política' }) {
  const player = GAME_STATE.player;
  if (player.hours < hours || player.funds < funds || player.politicalPoints < points) {
    const missing = [player.hours < hours ? `Te faltan ${hours - player.hours} horas. Avanza una semana o descansa.` : '', player.funds < funds ? `Te faltan $${(funds - player.funds).toLocaleString('es-CL')} de tesorería. Revisa Finanzas y los aportes semanales.` : '', player.politicalPoints < points ? `Te faltan ${points - player.politicalPoints} PP. Haz trabajo territorial.` : ''].filter(Boolean);
    warn(missing.join(' '));
    return false;
  }
  player.hours -= hours;
  player.funds -= funds;
  if (funds) recordMoney(GAME_STATE, 'treasury', -funds, label);
  player.politicalPoints -= points;
  return true;
}

function replaceState(state) {
  GAME_STATE = state;
}

export { initialState, GAME_STATE, pay, replaceState };
