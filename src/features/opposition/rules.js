import { localProfile, recordLocalContact } from '../territory/rules.js';
import { recordCivicSignal, civicWeek } from '../electorate/legacy.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { programmeIds } from '../programme/rules.js';

export const OPPOSITION_ACTIONS = {
  audit: { name: 'Fiscalizar un gobierno', hours: 12, funds: 100000, points: 0, weeks: 2, cooldown: 13 },
  alternative: { name: 'Presentar una alternativa', hours: 10, funds: 0, points: 3, weeks: 4, cooldown: 13 },
  organize: { name: 'Reconstruir red territorial', hours: 12, funds: 100000, points: 2, weeks: 4, cooldown: 13 },
  specialize: { name: 'Desarrollar especialidad', hours: 12, funds: 0, points: 4, weeks: 4, cooldown: 13 },
};
export const expertiseLevel = (state, issue) => state.opposition.specialties.find(row => row.name === state.player.name && row.issue === issue)?.level ?? 0;

export function oppositionReason(state, kind, post, policy) {
  const config = OPPOSITION_ACTIONS[kind];
  if (!config) return 'Selecciona una tarea de carrera.';
  if (state.localElection?.pendingSummary) return 'Confirma primero el recuento electoral.';
  if (state.opposition.mission) return 'Termina la tarea en curso antes de abrir otra.';
  const wait = config.cooldown - (civicWeek(state) - (state.opposition.lastActions[kind] ?? -100));
  if (wait > 0) return `Esta tarea vuelve a estar disponible en ${wait} semanas.`;
  const defeat = state.campaignHistory.some(row => row.name === state.player.name && row.won === false) || state.career.some(row => row.name === state.player.name && row.type === 'Elección' && row.title.startsWith('Candidatura no electa'));
  if (kind !== 'specialize' && ['alcalde','gobernador','presidente'].includes(state.player.officeId)) return 'El ejecutivo gestiona desde su despacho. La oposición puede continuar con sus tareas al dejar ese cargo.';
  if (kind !== 'specialize' && !state.player.officeId && !defeat) return 'Esta etapa se abre después de una derrota; también puedes ejercer fiscalización desde un cargo deliberante.';
  if (!policy || !programmeIds(state.player).includes(policy.id)) return 'Selecciona una propuesta de tu programa.';
  if (kind === 'specialize' && expertiseLevel(state, policy.issue) >= 3) return 'Ya alcanzaste la especialización máxima en esta área.';
  if (['audit','alternative'].includes(kind) && (!post || !['alcalde','gobernador','presidente'].includes(post.office) || post.holders.includes('player'))) return 'Selecciona un gobierno ajeno que puedas fiscalizar.';
  if (['audit','alternative'].includes(kind) && !['Chile',state.player.region,state.player.commune].includes(post.territory)) return 'Fiscaliza el gobierno de tu comuna, región o país.';
  if (kind === 'alternative' && !state.opposition.history.some(row => row.owner === state.player.name && row.kind === 'audit' && row.post === post.key && row.issue === policy.issue && civicWeek(state) - row.finished <= 52 && row.status === 'completed')) return 'Primero completa una fiscalización de esta área y gobierno. El informe tiene vigencia de un año.';
  return '';
}

export function beginOppositionTask(state, kind, post, policy) {
  const config = OPPOSITION_ACTIONS[kind];
  const now = civicWeek(state);
  const official = post && state.world.people[post.holders[0]];
  const needs = localProfile(state).needs;
  const scopes = post?.office === 'alcalde' ? ['Chile',post.region,post.territory] : ['Chile',post?.territory];
  const coverage = Math.min(30,state.publicServices.filter(row=>row.issue===policy.issue && scopes.includes(row.territory)).reduce((sum,row)=>sum+row.improvement,0));
  state.opposition.lastActions[kind] = now;
  state.opposition.mission = { kind, owner: state.player.name, post: post?.key || '', official: official?.name || '',
    person: official?.id || '', generation: official?.generation || 0, territory: ['organize','specialize'].includes(kind) ? state.player.commune : post.territory,
    region: state.player.region, policyId: policy.id, issue: policy.issue, opened: now, due: now + config.weeks,
    budget: post?.budget ?? 12000000, coverage, need: needs.find(row => row.issue === policy.issue)?.need ?? 0.5 };
  return state.opposition.mission;
}

export function advanceOpposition(state) {
  const now = civicWeek(state);
  if (state.opposition.lastTick === now) return;
  state.opposition.lastTick = now;
  const task = state.opposition.mission;
  if (!task || task.due > now) return;
  let detail;
  const samePerson = task.owner === state.player.name;
  if (!samePerson) detail = 'Tarea cerrada al cambiar de personaje. El sucesor puede iniciar su propia trayectoria.';
  else if (task.kind === 'audit') {
    const unresolved = task.coverage < 12 && task.need > 0.45;
    detail = `${task.official} · ${task.territory}: saldo observado al abrir el informe $${task.budget.toLocaleString('es-CL')}, cobertura ${task.coverage.toFixed(1)}/30 y necesidad ${(task.need*100).toFixed(0)} %. ${unresolved ? 'El informe identifica una brecha de atención.' : 'El informe reconoce la cobertura y sus límites.'} No acredita corrupción.`;
    state.player.politicalPoints += unresolved ? 4 : 2;
    state.player.nameRecognition = Math.min(100, state.player.nameRecognition + 1);
    state.party.influence = Math.min(100, state.party.influence + 2);
  } else if (task.kind === 'alternative') {
    const policy = POLICIES_CATALOG.find(row => row.id === task.policyId);
    recordCivicSignal(state, task.territory, policy, 2);
    state.party.influence = Math.min(100, state.party.influence + 3);
    state.player.nameRecognition = Math.min(100, state.player.nameRecognition + 2);
    detail = `Alternativa pública para ${task.issue} en ${task.territory}, fundada en un informe anterior. Influencia +3; reconocimiento +2. Su aprobación y financiamiento requieren un mandato y tramitación.`;
  } else if (task.kind === 'organize') {
    recordLocalContact(state,'vecinos',task.territory);
    state.volunteers = Math.min(500, state.volunteers + 15);
    state.player.nameRecognition = Math.min(100, state.player.nameRecognition + 2);
    detail = `${task.territory}: vínculo vecinal reconstruido, +15 voluntarios hasta el límite de 500 y reconocimiento +2.`;
  } else {
    let row = state.opposition.specialties.find(row => row.name === task.owner && row.issue === task.issue);
    if (!row) { row = { name: task.owner, issue: task.issue, level: 0 }; state.opposition.specialties.push(row); }
    row.level = Math.min(3, row.level + 1);
    state.player.attributes.negotiation = Math.min(100, state.player.attributes.negotiation + 1);
    detail = `${task.issue}: especialidad ${row.level}/3, negociación +1 hasta 100. Desde nivel 2 las negociaciones personales del área cuestan 6 h.`;
  }
  const record = { ...task, status: samePerson ? 'completed' : 'cancelled', finished: now, detail };
  state.opposition.history.unshift(record);
  state.opposition.history.length = Math.min(64, state.opposition.history.length);
  state.opposition.specialties = state.opposition.specialties.filter(row => row.name === state.player.name || state.opposition.history.some(task => task.owner === row.name));
  state.career.unshift({ date: `Semana ${state.week}, ${state.year}`, name: task.owner, office: state.player.officeId, type: task.kind === 'specialize' ? 'Especialidad' : 'Oposición', title: detail });
  state.opposition.mission = null;
}
