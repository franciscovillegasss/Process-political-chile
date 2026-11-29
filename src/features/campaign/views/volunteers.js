import { VOLUNTEER_LIMIT } from '../rules.js';
import { card, format } from '../../../ui/cards.js';
const element = id => document.getElementById(id);

export function renderVolunteers(state, election) {
  const { campaign, volunteers } = state;
  const trained = Math.min(campaign.trained, volunteers);
  element('volunteers-count-disp').textContent = `${format(volunteers)} / ${VOLUNTEER_LIMIT}`;
  element('volunteer-status').textContent = `${format(trained)} capacitados · brigada completa con rendimiento gradual · ${campaign.mobilized ? `${campaign.mobilized} movilizados esta semana` : 'Brigada disponible esta semana'}`;
  element('recruit-volunteers').disabled = volunteers >= VOLUNTEER_LIMIT;
  element('train-volunteers').disabled = trained >= volunteers;
  element('deploy-volunteers').disabled = !election || !volunteers || Boolean(campaign.mobilized);
  element('campaign-activity').replaceChildren(...campaign.activity
    .filter(entry => entry && typeof entry === 'object')
    .slice(0, 5)
    .map(entry => card(`Semana ${entry.week} · ${entry.title}`, String(entry.detail))));}
