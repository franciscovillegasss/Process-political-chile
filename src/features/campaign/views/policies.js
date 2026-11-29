import { renderProgramme } from '../../programme/view.js';
import { programmeIds, priorityRevision } from '../../programme/rules.js';
import { POLICIES_CATALOG } from '../../character/programs.js';
import { policyUrgency, messageImpact } from '../../electorate/rules.js';
import { card, format, pct } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderPolicies(state, election, climate, chosen) {
  const { player, campaign } = state;
  renderProgramme(state);
  element('campaign-climate').textContent = `Agenda: ${climate.agenda.title} · ${climate.agenda.topics.join(', ')}
Afinidad de programa y prioridades: ${pct(climate.fit * 100)} · coherencia con tu partido: ${player.partyId === 'IND' ? 'independiente' : pct(climate.coherence * 100)} · confianza por estabilidad del programa: ${pct(climate.trust * 100)} · gestión del mandato: ×${format(Number(climate.trackRecord.toFixed(3)))} · memoria comunal: ×${format(Number(climate.localBoost.toFixed(3)))} · reputación de promesas: ×${format(Number(climate.reputation.toFixed(2)))} · conversión electoral: ×${format(Number(climate.multiplier.toFixed(2)))}`;
  element('player-core-policies-container').replaceChildren(...climate.policyResults.map(item => {
    const { policy, urgency, fit, coherence, emphasis } = item;
    const demand = urgency >= 0.75 ? 'Alta demanda' : urgency >= 0.45 ? 'Demanda media' : 'Demanda baja';
    const impact = messageImpact(item, player.attributes.oratory);
    return card(policy.name, `${policy.issue} · ${demand}
Afinidad con el electorado: ${pct(fit * 100)}${player.partyId === 'IND' ? '' : ` · coherencia partidaria: ${pct(coherence * 100)}`}
Énfasis actual: ${format(Number(emphasis.toFixed(1)))} / 4 · efecto estimado al promover: +${impact} puntos`, {
      label: 'Promover este eje (10 h)',
      disabled: !election || Boolean(campaign.policyWeek),
      reason: !election ? 'Inscribe una candidatura para promover tus ejes.' : 'Ya promoviste un eje esta semana; vuelve la próxima.',
      run: () => window.promotePolicy(policy.id),
    });
  }));
  element('policy-campaign-help').textContent = election
    ? 'Promueve un eje por semana. La demanda y la afinidad pesan por separado. Repetir un mensaje saturado rinde menos.'
    : 'Estos son tus ejes. Inscribe una candidatura para promoverlos y adaptar el programa.';
  const revision = element('policy-revision');
  revision.classList.remove('hidden');
  const current = element('revision-current');
  const next = element('revision-new');
  const currentId = current.value;
  const nextId = next.value;
  current.replaceChildren(...chosen.map(policy => new Option(policy.name, policy.id)));
  if (chosen.some(policy => policy.id === currentId)) current.value = currentId;
  const alternatives = POLICIES_CATALOG.filter(policy => !player.corePolicies.includes(policy.id))
    .sort((a, b) => policyUrgency(state, b.issue) - policyUrgency(state, a.issue));
  next.replaceChildren(...alternatives.map(policy => new Option(`${policyUrgency(state, policy.issue) >= 0.75 ? 'Prioridad alta · ' : ''}${programmeIds(player).includes(policy.id) ? 'En tu programa · ' : 'Nueva convicción · '}${policy.issue} · ${policy.name}`, policy.id)));
  if (alternatives.some(policy => policy.id === nextId)) next.value = nextId;
  const revised = campaign.lastProgramChange === state.year * 52 + state.week;
  const updateRevision = () => {
    const preview = priorityRevision(state, current.value, next.value);
    element('revision-apply').disabled = Boolean(preview.error);
    element('revision-apply').dataset.unavailable = preview.error || '';
    if (preview.error) element('revision-status').textContent = preview.error;
    else element('revision-status').textContent = `${preview.changesConviction ? 'Nueva convicción: afecta la credibilidad durante la campaña.' : 'Nueva prioridad del mismo programa: conservas credibilidad.'} Costo: ${preview.hours} h${preview.points ? ' y ' + preview.points + ' PP' : ''}.`;
  };
  current.onchange = next.onchange = updateRevision;
  updateRevision();
  element('revision-status').textContent = revised ? 'Ya revisaste un eje esta semana.'
    : 'Cambiar prioridades dentro del programa cuesta 4 h y conserva credibilidad. Adoptar una convicción nueva cuesta 12 h y, durante la campaña, 3 PP; requiere cuatro semanas entre cambios y afecta la confianza.';
  updateRevision();

}
