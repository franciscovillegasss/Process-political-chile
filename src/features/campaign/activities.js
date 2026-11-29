import { clamp } from '../../shared/random.js';

export const ACTIVITIES = {
  entrevista: { name: 'Entrevista local', goal: 'Reconocimiento', hours: 8, funds: 0, recognition: 1.8, motivation: 0, support: 0,
    detail: 'Da a conocer tu nombre. No entrega apoyo directo.' },
  historia: { name: 'Presentar tu historia', goal: 'Reconocimiento', hours: 4, funds: 180_000, recognition: 2.4, motivation: 0, support: 0,
    detail: 'Difusión personal financiada con el saldo de campaña o la reserva.' },
  escucha: { name: 'Escuchar al barrio', goal: 'Confianza y PP', hours: 12, funds: 0, recognition: 0.4, motivation: 2, support: 12, rewardPoints: 1,
    detail: 'Una actividad semanal para escuchar necesidades y recuperar 1 PP.' },
  asamblea: { name: 'Asamblea de simpatizantes', goal: 'Motivación electoral', hours: 10, funds: 100_000, recognition: 0.3, motivation: 9, support: 12,
    detail: 'Convence a tus simpatizantes de participar. Su efecto es mayor con voto voluntario.' },
  movilizacion: { name: 'Plan de participación', goal: 'Motivación electoral', hours: 8, funds: 200_000, recognition: 0, motivation: 13, support: 0,
    detail: 'Voluntarios recuerdan fechas y locales. Requiere al menos 20 voluntarios.' },
  formacion: { name: 'Taller de oratoria', goal: 'Desarrollo personal', hours: 12, funds: 120_000, recognition: 0, motivation: 0, support: 0,
    detail: 'Mejora 1 punto de oratoria cada cuatro semanas, hasta 90.' },
};

export function activityReason(state, key, election) {
  const action = ACTIVITIES[key];
  if (!action) return 'Elige una actividad disponible.';
  if (state.localElection?.pendingSummary) return 'Confirma el recuento electoral antes de iniciar otra actividad.';
  if (action.motivation && !election) return 'Inscribe una candidatura para motivar a tu electorado.';
  if (action.motivation && !election.turnoutEnabled) return 'Esta candidatura conserva el conteo anterior. La motivación estará disponible en la siguiente inscripción; puedes seguir haciendo campaña con las demás actividades.';
  if ((state.campaign.activityUses?.[key] ?? -1) === state.year * 52 + state.week) return 'Ya realizaste esta actividad. Vuelve la próxima semana.';
  if (key === 'movilizacion' && state.volunteers < 20) return 'Recluta al menos 20 voluntarios en Campaña → Voluntarios.';
  if (key === 'formacion' && state.year * 52 + state.week - (state.campaign.lastTraining ?? -100) < 4) return 'El taller vuelve a estar disponible cuatro semanas después del anterior.';
  if (key === 'formacion' && state.player.attributes.oratory >= 90) return 'Alcanzaste el máximo de oratoria que ofrece este taller (90).';
  return '';
}

export function applyActivity(state, key, election) {
  const action = ACTIVITIES[key];
  state.campaign.activityUses[key] = state.year * 52 + state.week;
  const recognition = Math.min(action.recognition, 100 - state.player.nameRecognition);
  state.player.nameRecognition += recognition;
  if (action.rewardPoints) state.player.politicalPoints += action.rewardPoints;
  if (key === 'formacion') {
    state.player.attributes.oratory++;
    state.campaign.lastTraining = state.year * 52 + state.week;
  }
  const motivation = election ? Math.min(action.motivation, 100 - (election.motivation ?? 40)) : 0;
  if (election) {
    election.motivation = clamp((election.motivation ?? 40) + motivation, 0, 100);
    election.support += action.support;
  }
  return [`Reconocimiento +${recognition.toFixed(1)} pp`, motivation ? `motivación +${motivation.toFixed(1)}` : '',
    election && action.support ? `apoyo +${action.support}` : '', action.rewardPoints ? `+${action.rewardPoints} PP` : '',
    key === 'formacion' ? 'oratoria +1' : ''].filter(Boolean).join(' · ');
}
