import { renderFinance } from './finance-view.js';
import { renderActivities } from './activity-view.js';
import { electionField } from '../elections/field.js';
import { POLICIES_CATALOG } from '../character/programs.js';
import { campaignClimate } from '../electorate/rules.js';
import { renderOutreach } from './views/outreach.js';
import { renderPolls } from './views/polls.js';
import { renderMarketing } from './views/marketing.js';
import { renderPolicies } from './views/policies.js';
import { renderVolunteers } from './views/volunteers.js';
export { renderCountry } from './views/country.js';

export function renderCampaign(state, election) {
  renderFinance(state, election);
  renderActivities(state, election);
  const climate = campaignClimate(state);
  const field = election ? electionField(election, state.player, state.week, climate, state.roster) : null;
  const chosen = state.player.corePolicies.map(id => POLICIES_CATALOG.find(policy => policy.id === id)).filter(Boolean);
  renderOutreach(state, election, field, new Set(chosen.map(policy => policy.issue)));
  renderPolls(state, election);
  renderMarketing(state, election, chosen);
  renderPolicies(state, election, climate, chosen);
  renderVolunteers(state, election);
}
