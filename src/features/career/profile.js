import { renderHistory } from './history-view.js';
import { successorPreview } from './succession.js';
import { syncPlayerOffice } from '../world/rules.js';
import { profileAllows } from '../elections/rm-profile.js';
import { renderAll } from '../../app/render.js';
import { GAME_STATE } from '../../app/state.js';
import { initialCampaign } from '../campaign/rules.js';
import { giveUpOffice, recordCareer } from './rules.js';
import { activeElection } from '../elections/actions.js';
import { CHILE_GEO } from '../../shared/geography.js';
import { element, showToast, warn } from '../../shared/dom.js';

function retire() {
  const { player, year } = GAME_STATE;
  recordCareer(GAME_STATE, 'Retiro', `${player.name} deja la primera línea a los ${player.age} años.`);
  const next = successorPreview(GAME_STATE);
  giveUpOffice(GAME_STATE);
  const heir = element('successor-name').value.trim().slice(0, 60) || `${player.name.split(' ')[0]} ${player.name.split(' ').at(-1)} (${year})`;
  Object.assign(player, { name: heir, age: 25, approval: 52, politicalPoints: 20,
    nameRecognition: next.recognition, funds: next.funds, attributes: next.attributes, corePolicies: next.policies, hiredStaffIds: [], hours: 100, maxHours: 100, baseHours: 100, workContract: false, lastProfessional: -1, lastTalk: -100, lastContractWeek: -1, personalEarned: 0, campaignReserve: next.campaignReserve, personalFunds: 2_000_000 });
  GAME_STATE.campaign = initialCampaign();
  GAME_STATE.volunteers = next.volunteers;
  GAME_STATE.party.influence = next.influence;
  GAME_STATE.organization.directorUntil = 0;
  GAME_STATE.organization.challenge = null;
  GAME_STATE.organization.lockedUntil = 0;
  for (const member of GAME_STATE.organization.members) member.loyalty = Math.round(member.loyalty * next.relations);
  GAME_STATE.party.loyalty = 50;
  GAME_STATE.party.backed = [];
  GAME_STATE.party.successfulAllies = 0;
  GAME_STATE.party.coalitions = [];
  GAME_STATE.party.endorsementYear = 0;
  GAME_STATE.party.primaries = [];
  GAME_STATE.party.lastMeeting = -100;
  GAME_STATE.party.lastFaction = -100;
  for (const person of Object.values(GAME_STATE.world?.people ?? {})) {
    person.relation = Math.round(person.relation * next.relations);
    person.lastMeeting = -100;
  }
  syncPlayerOffice(GAME_STATE);
  recordCareer(GAME_STATE, 'Sucesión', `${heir} continúa la trayectoria política de la familia.`);
  element('successor-name').value = '';
  renderAll();
  showToast('Nueva generación', `${heir} continúa con el legado y parte de la red territorial.`);
}

const retirePolitician = function() {
  if (GAME_STATE.player.age < 70 || activeElection() || GAME_STATE.localElection?.pendingSummary) return warn('El retiro voluntario está disponible desde los 70 años entre campañas.');
  retire();
};

function renderCareer() { renderHistory(GAME_STATE); }

const changeDomicile = function() {
  if (GAME_STATE.player.officeId || activeElection() || GAME_STATE.localElection?.pendingSummary) return warn('Puedes cambiar de domicilio entre mandatos y fuera de campaña.');
  const select = element('domicile-select');
  if (!select.value) return warn('Selecciona tu nuevo domicilio.');
  const [region, district, commune] = JSON.parse(select.value);
  if (!profileAllows(GAME_STATE.profile, region) || !CHILE_GEO[region]?.districts[district]?.communes.includes(commune) || GAME_STATE.player.commune === commune) {
    return warn('Elige una comuna distinta.');
  }
  Object.assign(GAME_STATE.player, { region, district, commune });
  GAME_STATE.player.nameRecognition = Math.max(8, GAME_STATE.player.nameRecognition - 8);
  GAME_STATE.campaign.focus = -1;
  recordCareer(GAME_STATE, 'Domicilio', `Cambió su domicilio electoral a ${commune}.`);
  renderAll();
  showToast('Domicilio actualizado', `La siguiente candidatura utilizará ${commune} y su distrito.`, 'success');
};

function initDomicile() {
  const select = element('domicile-select');
  select.add(new Option('Selecciona una comuna', ''));
  for (const [region, data] of Object.entries(CHILE_GEO)) {
    for (const [district, entry] of Object.entries(data.districts)) {
      for (const commune of entry.communes) select.add(new Option(`${commune} · ${district}`, JSON.stringify([region, district, commune])));
    }
  }
}

const renderProfileAttributes = function() {
  const list = document.getElementById('profile-attributes-list');
  if (!list) return;
  const attrs = GAME_STATE.player.attributes || { oratory: 60, charisma: 55, negotiation: 50, management: 55 };
  list.innerHTML = `
    <div class="flex justify-between p-1 bg-white border rounded"><span>🎙️ Oratoria y Debate:</span><strong>${attrs.oratory}/100</strong></div>
    <div class="flex justify-between p-1 bg-white border rounded"><span>✨ Carisma Popular:</span><strong>${attrs.charisma}/100</strong></div>
    <div class="flex justify-between p-1 bg-white border rounded"><span>🤝 Negociación Política:</span><strong>${attrs.negotiation}/100</strong></div>
    <div class="flex justify-between p-1 bg-white border rounded"><span>📊 Capacidad de Gestión:</span><strong>${attrs.management}/100</strong></div>
    <div class="flex justify-between p-1 bg-blue-50 border border-blue-200 rounded text-blue-900"><span>🚩 Facción Interna:</span><strong><span id="profile-faction"></span></strong></div>
  `;
  document.getElementById('profile-faction').textContent = GAME_STATE.player.faction;
};

export { retire, retirePolitician, renderCareer, changeDomicile, initDomicile, renderProfileAttributes };
