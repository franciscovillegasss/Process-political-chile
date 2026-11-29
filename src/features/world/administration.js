import { improveService } from '../career/public-services.js';
import { partyBloc } from './rules.js';
import { clamp, hash } from '../../shared/random.js';

const PRIORITIES = { ofic: ['Salud', 'Educación', 'Pensiones'], cv: ['Economía', 'Trabajo y transporte', 'Vivienda y ciudad'],
  rep: ['Seguridad', 'Instituciones y derechos', 'Economía'], cent: ['Salud', 'Instituciones y derechos', 'Medioambiente'] };

export function simulateAdministrations(state) {
  const world = state.world;
  const now = state.year * 52 + state.week;
  if (!world || state.week % 13 !== 0 || world.lastAdministration === now) return;
  world.lastAdministration = now;
  for (const post of world.posts) {
    if (!['alcalde', 'gobernador', 'presidente'].includes(post.office) || post.holders[0] === 'player') continue;
    const person = world.people[post.holders[0]];
    if (!person) continue;
    post.budget ??= 12_000_000;
    post.budgetYear ??= state.year;
    if (post.budgetYear < state.year) {
      post.budget = Math.min(12_000_000, post.budget + 6_000_000);
      post.budgetYear = state.year;
    }
    if (post.budget < 1_000_000) {
      person.approval = Math.max(0, (person.approval ?? 50) - 1);
      continue;
    }
    post.budget -= 1_000_000;
    const priorities = PRIORITIES[partyBloc(person.party)];
    const issue = priorities[hash(`${person.id}/${state.year}/${state.week}`) % priorities.length];
    const quality = 0.2 + person.skill / 100;
    const territory = post.office === 'presidente' ? 'Chile' : post.territory;
    improveService(state, issue, quality, territory);
    person.approval = clamp((person.approval ?? 50) + quality * 0.3 - 0.15, 0, 100);
    person.lastPolicy = `${issue} · $1.000.000 ejecutados · cobertura +${quality.toFixed(1)}`;
    if (post.office === 'presidente') {
      const bloc = partyBloc(person.party);
      state.macroMetrics.gdpGrowth = clamp(state.macroMetrics.gdpGrowth + (bloc === 'cv' ? 0.04 : -0.02), -8, 8);
      state.socialTension = clamp(state.socialTension + (bloc === 'cent' ? -0.4 : 0.1), 0, 100);
      state.newsFeed.unshift({ date: `Semana ${state.week}, ${state.year}`, source: 'Gobierno de la simulación',
        title: `${person.name} priorizó ${issue.toLowerCase()} en su ejecución presupuestaria.` });
      state.newsFeed.length = Math.min(36, state.newsFeed.length);
    }
  }
}
