import { reconcileOrganization } from '../organization/rules.js';
import { GAME_STATE, pay } from '../../app/state.js';
import { element, warn } from '../../shared/dom.js';
import { CHILE_PARTIES } from '../../shared/parties.js';
import { recordCareer } from '../career/rules.js';
import { reportCampaign } from '../campaign/actions.js';
import { foundationReason, foundationRecruitment, foundationWeek, startFoundation, registerFoundation } from './foundation.js';

export function organizeParty(action) {
  if (!['start', 'recruit', 'committee', 'register'].includes(action)) return warn('Elige una etapa del partido.');
  const reason = foundationReason(GAME_STATE, action);
  if (reason) return warn(reason);
  if (action === 'start') {
    const name = element('foundation-name').value.trim().replace(/\s+/g, ' ');
    const acronym = element('foundation-acronym').value.trim().toUpperCase();
    if (name.length < 4 || name.length > 50 || !/^[\p{L}\p{N} .'-]+$/u.test(name) || !/^[A-ZÁÉÍÓÚÑ]{2,8}$/.test(acronym)) return warn('Escribe un nombre de 4 a 50 caracteres y una sigla de 2 a 8 letras.');
    if (CHILE_PARTIES.some(p => p.id === acronym || p.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es')) || ['IND', 'CUSTOM'].includes(acronym)) return warn('Elige un nombre y una sigla distintos de las organizaciones existentes.');
    if (!pay({ hours: 16, funds: 500_000, points: 8 })) return;
    startFoundation(GAME_STATE, name, acronym);
    reconcileOrganization(GAME_STATE);
    recordCareer(GAME_STATE, 'Partido propio', `Inició ${name} (${acronym}). Origen: ${GAME_STATE.party.custom.origin}.`);
    return reportCampaign('Movimiento presentado', 'Comienzas con organización débil y sin respaldo del partido anterior. Reúne 150 adherentes y tres redes locales para constituirlo.');
  }
  const custom = GAME_STATE.party.custom;
  if (action === 'recruit') {
    if (!pay({ hours: 8, funds: 100_000 })) return;
    const recruited = foundationRecruitment(GAME_STATE);
    custom.members += recruited;
    custom.lastRecruit = foundationWeek(GAME_STATE);
    GAME_STATE.party.influence = Math.min(100, GAME_STATE.party.influence + 1);
    return reportCampaign('Adherentes convocados', `+${recruited} adherentes. Total ${custom.members}.`);
  }
  if (action === 'committee') {
    if (!pay({ hours: 12, funds: 150_000, points: 1 })) return;
    custom.committees++;
    custom.lastCommittee = foundationWeek(GAME_STATE);
    return reportCampaign('Red local organizada', `${custom.committees}/3 redes listas. Su organización se conserva entre elecciones.`);
  }
  if (!pay({ hours: 12, funds: 500_000, points: 5 })) return;
  registerFoundation(GAME_STATE);
  reconcileOrganization(GAME_STATE);
  recordCareer(GAME_STATE, 'Partido propio', `Constituyó ${custom.name} (${custom.acronym}).`);
  reportCampaign('Partido constituido', 'Tu nombre aparecerá en las nuevas papeletas. Compites con tu propia lista y sin aporte de primaria. Amplía tu base hasta 600 adherentes para superar la desventaja organizativa.');
}
