import { clamp } from '../../shared/random.js';

export const AGENDAS = [
  { title: 'Costo de vida y empleo', topics: ['Economía', 'Trabajo y transporte', 'Vivienda y ciudad'], economy: -0.45, authority: 0, weights: [36, 46, 18] },
  { title: 'Seguridad y convivencia', topics: ['Seguridad', 'Vivienda y ciudad', 'Instituciones y derechos'], economy: 0, authority: 0.8, weights: [23, 41, 36] },
  { title: 'Reformas sociales y servicios públicos', topics: ['Salud', 'Pensiones', 'Educación'], economy: -1, authority: -0.35, weights: [47, 39, 14] },
  { title: 'Sequía y recuperación territorial', topics: ['Medioambiente', 'Vivienda y ciudad', 'Trabajo y transporte'], economy: -0.35, authority: -0.4, weights: [36, 48, 16] },
  { title: 'Inversión y recuperación económica', topics: ['Economía', 'Trabajo y transporte', 'Educación'], economy: 0.8, authority: 0.15, weights: [18, 46, 36] },
  { title: 'Confianza institucional', topics: ['Instituciones y derechos', 'Seguridad', 'Salud'], economy: 0, authority: -0.55, weights: [31, 50, 19] },
];

export function publicAgenda(state) {
  const { year, week } = state;
  if (state.society) return AGENDAS[state.society.agendaIndex];
  const phase = Math.floor((week - 1) / 8);
  return AGENDAS[((year - 2024 + phase) % AGENDAS.length + AGENDAS.length) % AGENDAS.length];
}

export function policyUrgency(state, issue) {
  const { inflation, gdpGrowth, unemployment, victimizationRate } = state.macroMetrics;
  const pressure = {
    'Economía': inflation >= 4 || gdpGrowth < 2,
    'Trabajo y transporte': unemployment >= 8,
    'Seguridad': victimizationRate >= 57,
    'Vivienda y ciudad': inflation >= 4,
    'Instituciones y derechos': state.socialTension >= 45,
    'Salud': state.socialTension >= 45,
  };
  const index = publicAgenda(state).topics.indexOf(issue);
  return clamp((index === -1 ? 0.23 : 0.91 - index * 0.14) + (pressure[issue] ? 0.18 : 0), 0, 1);
}
