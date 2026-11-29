import { GAME_STATE } from '../../app/state.js';
import { element, showToast } from '../../shared/dom.js';
import { switchMainView } from '../../ui/navigation.js';
import { anchorScript, takeEdition } from './rules.js';

let context = 'view-news';
export function renderNewsroom() {
  const count = GAME_STATE.newsroom.pending.length;
  element('newsroom-open').textContent = count ? `Noticiero · ${count} titulares` : 'Noticiero';
  element('newsroom-open').classList.toggle('has-news', count > 0);
  element('newsroom-auto').checked = GAME_STATE.newsroom.automatic;
  element('newsroom-setting').checked = GAME_STATE.newsroom.automatic;
}

export function openNewsroom(automatic = false) {
  const dialog = element('newsroom-dialog');
  if (document.querySelector('dialog[open]')) return;
  const edition = takeEdition(GAME_STATE, automatic);
  if (!edition) { if (!automatic) showToast('País en Directo', 'El próximo hito importante aparecerá aquí. También puedes consultar las noticias de la partida.'); return; }
  const { lead, others } = edition;
  context = lead.kind === 'election' ? 'view-elections' : lead.kind === 'law' ? 'view-office' : 'view-news';
  element('newsroom-date').textContent = `Semana ${lead.week % 52 || 52} · ${Math.floor((lead.week - 1) / 52)}`;
  element('newsroom-category').textContent = { election: 'Edición electoral', law: 'Congreso y gobierno', country: 'Agenda país' }[lead.kind];
  element('newsroom-headline').textContent = lead.headline;
  element('newsroom-anchor').textContent = anchorScript(lead);
  element('newsroom-body').textContent = lead.body;
  element('newsroom-impact').textContent = lead.impact;
  element('newsroom-rundown').textContent = others.length ? others.map(item => item.headline).join(' · ') : 'Información para entender el escenario y elegir tu siguiente paso.';
  renderNewsroom();
  dialog.showModal();
  element('newsroom-close').focus();
}

export function closeNewsroom() { element('newsroom-dialog').close(); }
export function openNewsContext() { closeNewsroom(); switchMainView(context); }
export function setNewsroomAutomatic(value) { GAME_STATE.newsroom.automatic = Boolean(value); renderNewsroom(); }
export function resetNewsroom() { closeNewsroom(); context = 'view-news'; }
