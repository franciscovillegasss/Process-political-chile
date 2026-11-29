import { SERVICE_ISSUES } from '../career/public-services.js';

export function validateEvents(state) {
  const now = state.year * 52 + state.week;
  const valid = event => event && ['incident', 'debate'].includes(event.type) && typeof event.title === 'string' &&
    SERVICE_ISSUES.includes(event.issue) && Number.isSafeInteger(event.opened) && event.opened <= now &&
    Number.isSafeInteger(event.deadline) && event.deadline > event.opened && event.deadline <= event.opened + 4 && typeof event.election === 'string';
  if (!Number.isSafeInteger(state.events.seed) || state.events.seed < 0 || state.events.seed > 4294967295 || !Number.isSafeInteger(state.events.lastChecked) || state.events.lastChecked < -1 || state.events.lastChecked > now) throw new Error('Azar de acontecimientos inválido');
  if (!Number.isSafeInteger(state.events.lastCreated) || state.events.lastCreated > now ||
      (state.events.active !== null && (!valid(state.events.active) || state.events.active.deadline <= now)) ||
      state.events.history.length > 24 || !state.events.history.every(event => valid(event) &&
        ['listen', 'community', 'public', 'oversight', 'programme', 'contrast', 'agreement', 'expired'].includes(event.choice) &&
        Number.isSafeInteger(event.resolved) && event.resolved >= event.opened && event.resolved <= now && typeof event.detail === 'string')) {
    throw new Error('Acontecimiento inválido');
  }
  const society = state.society;
  if (society !== null && (!Number.isInteger(society.agendaIndex) || society.agendaIndex < 0 || society.agendaIndex > 5 ||
      !Number.isSafeInteger(society.changed) || society.changed > now || !Number.isSafeInteger(society.lastReview) || society.lastReview > now ||
      !Array.isArray(society.weights) || society.weights.length !== 3 || !society.weights.every(value => Number.isFinite(value) && value > 0 && value < 100) ||
      Math.abs(society.weights.reduce((sum, value) => sum + value, 0) - 100) > 0.01)) throw new Error('Agenda social inválida');
}
