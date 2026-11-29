import { partyFactions } from './foundation.js';
import { renderFoundation } from './foundation-view.js';
import { element } from '../../shared/dom.js';
import { GOVERNMENT_BLOCS } from '../career/governance-rules.js';
import { SERVICE_ISSUES } from '../career/public-services.js';
import { primaryScore } from './rules.js';

function options(id, rows) {
  const select = element(id);
  const previous = select.value;
  select.replaceChildren(...rows.map(([value, label]) => new Option(label, value)));
  if (rows.some(([value]) => value === previous)) select.value = previous;
}

export function renderParty(state) {
  renderFoundation(state);
  const party = state.party;
  element('party-status').textContent = `Influencia ${party.influence.toFixed(0)}/100 · confianza interna ${party.loyalty.toFixed(0)}/100 · preparación para respaldo ${primaryScore(state)}/100.`;
  options('party-faction', partyFactions(state).map(faction => [faction, faction]));
  if (partyFactions(state).includes(state.player.faction)) element('party-faction').value = state.player.faction;
  options('coalition-bloc', GOVERNMENT_BLOCS.map(bloc => [bloc.id, `${bloc.name} · ${bloc.concession}`]));
  options('coalition-issue', SERVICE_ISSUES.map(issue => [issue, issue]));
  element('coalition-history').textContent = party.coalitions.length ? party.coalitions.map(deal => `${deal.issue} · ${GOVERNMENT_BLOCS.find(bloc => bloc.id === deal.bloc).name} · ${Math.ceil((deal.until - state.year * 52 - state.week) / 52)} años restantes`).join('\n') : 'Sin coaliciones vigentes.';
  element('primary-result').textContent = party.primaries[0] ? `${party.primaries[0].year} · ${party.primaries[0].office} · ${party.primaries[0].won ? 'respaldo obtenido' : 'sin respaldo'} · ${party.primaries[0].score} frente a ${party.primaries[0].rivalScore}` : 'La primaria decide el respaldo de la organización. Puedes competir con tus propios recursos.';
}
