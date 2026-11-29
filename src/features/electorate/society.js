import { AGENDAS } from './agenda.js';
import { localProfile } from '../territory/rules.js';
import { hash } from '../../shared/random.js';

export function advanceSociety(state) {
  const now = state.year * 52 + state.week;
  if (state.society && (state.week % 4 !== 0 || state.society.lastReview === now)) return;
  const { inflation, unemployment, gdpGrowth, victimizationRate } = state.macroMetrics;
  const needs = localProfile(state).needs;
  const need = issue => needs.find(entry => entry.issue === issue)?.need ?? 0.5;
  const incident = state.events.active?.issue;
  const scores = [
    1.2 + Math.max(0, inflation - 3) * 0.7 + Math.max(0, unemployment - 7) * 0.3,
    1 + Math.max(0, victimizationRate - 54) * 0.3 + need('Seguridad'),
    1.1 + need('Salud') + need('Educación') + Math.max(0, state.socialTension - 40) * 0.03,
    0.5 + need('Medioambiente') + (incident === 'Medioambiente' ? 4 : 0),
    0.7 + Math.max(0, 2.5 - gdpGrowth) + need('Trabajo y transporte'),
    0.5 + Math.max(0, state.socialTension - 35) * 0.06 + (incident === 'Instituciones y derechos' ? 4 : 0),
  ].map((score, index) => score + (hash(`${state.year}/${state.week}/${index}`) % 30) / 100);
  const current = state.society?.agendaIndex;
  let next = scores.indexOf(Math.max(...scores));
  if (state.society && now - state.society.changed < 8 && !incident) next = current;
  const prior = state.society;
  const target = AGENDAS[next].weights;
  const weights = (prior?.weights ?? [34, 40, 26]).map((value, index) => value + (target[index] - value) * 0.12);
  state.society = { agendaIndex: next, changed: next === current ? prior.changed : now,
    lastReview: now, weights };
}
