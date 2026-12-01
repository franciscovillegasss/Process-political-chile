import { controlReason, registrationReason, campaignReason } from './requirements.js';
import { electionWeek } from '../features/elections/offices.js';
import { element, showToast } from '../shared/dom.js';

const notes = new WeakMap();
let sequence = 0;
function reasonFor(state, button) {
  if (button.dataset.unavailable) return button.dataset.unavailable;
  const id = button.id;
  if (id === 'local-register') return registrationReason(state) || 'No hay cargos habilitados para tu edad y territorio. Consulta el calendario y sus edades mínimas.';
  if (id.startsWith('marketing-')) return campaignReason(state) || 'Esta pauta ya se contrató. Se renueva la próxima semana.';
  if (id === 'commission-poll') return campaignReason(state) || 'Ya encargaste un sondeo esta semana. Puedes pedir otro al avanzar el turno.';
  if (id === 'train-volunteers') return state.volunteers ? 'Todos tus voluntarios ya están capacitados. Recluta más para ampliar la brigada.' : 'Primero recluta voluntarios.';
  if (id === 'recruit-volunteers') return 'Llegaste al límite de 500 voluntarios.';
  if (id === 'deploy-volunteers') return campaignReason(state) || (!state.volunteers ? 'Primero recluta voluntarios.' : 'La brigada ya se movilizó. Vuelve la próxima semana.');
  if (id === 'revision-apply') return campaignReason(state) || 'Revisa el plazo de cuatro semanas y elige una propuesta diferente.';
  if (id === 'gov-vote') return state.mandate?.project ? 'Este expediente ya se votó con los apoyos actuales. Negocia una concesión para poder votar otra vez.' : 'Presenta primero un expediente desde Cargo.';
  if (id === 'gov-propose' || id === 'mandate-propose') return 'Ya tienes un expediente activo. Complétalo o retíralo antes de presentar otro.';
  if (id === 'gov-implement') return 'Aprueba el expediente en las cámaras correspondientes antes de iniciar la ejecución.';
  if (['gov-negotiate', 'gov-withdraw'].includes(id)) return 'Necesitas un expediente en debate. Los proyectos ya autorizados pasan a ejecución.';
  if (id === 'gov-fund-service') return 'Necesitas $1.000.000 de presupuesto público libre. Los fondos comprometidos en proyectos se reservan.';
  if (id === 'tv-pause') return 'El escrutinio ya terminó. Cierra la transmisión o vuelve a reproducirla en Elecciones.';
  return button.title || (state.mandate ? 'Esta decisión ya se registró o necesita una etapa previa. Consulta el estado del expediente.' : 'Necesitas una candidatura o un cargo para esta acción. Consulta Elecciones.');
}

export function renderAvailability(state) {
  for (const button of document.querySelectorAll('button:not(.availability-help)')) {
    const call = button.getAttribute('onclick')?.match(/window\.(\w+)\((?:['"]?([^'"),]*))?/);
    const managed = call ? controlReason(state, call[1], call[2]) : undefined;
    if (managed !== undefined) {
      if (button.disabled !== Boolean(managed)) button.disabled = Boolean(managed);
      button.dataset.unavailable = managed;
    }
    let note = notes.get(button);
    if (!button.disabled) {
      note?.remove();
      button.removeAttribute('aria-describedby');
      continue;
    }
    const reason = reasonFor(state, button);
    if (!note || !note.isConnected) {
      note = document.createElement('span');
      note.className = 'unavailable-reason';
      note.id = `action-requirement-${++sequence}`;
      button.insertAdjacentElement('afterend', note);
      notes.set(button, note);
    }
    if (note.textContent !== reason) note.textContent = reason;
    button.setAttribute('aria-describedby', note.id);
  }
  const hint = element('play-guide-status');
  if (hint) hint.textContent = state.localElection?.pendingSummary ? 'Confirma el recuento en Elecciones para continuar.'
    : state.organization?.challenge ? `Disputa interna: quedan ${Math.max(0,state.organization.challenge.deadline-state.year*52-state.week)} semanas. Revisa Políticos → Mi organización antes de avanzar.`
    : !campaignReason(state) ? `Campaña en curso: combina reconocimiento, propuestas y motivación. Votación en la semana ${state.localElection.runoffWeek || electionWeek(state.year)}.`
    : state.player.officeId ? 'Gestiona proyectos desde Cargo. Tu asignación semanal acumula una reserva exclusiva de campaña.'
    : registrationReason(state) || 'Ya puedes inscribirte en Elecciones. También puedes preparar tu organización y tu reconocimiento.';
}

export function explainElectionCalendar(state) {
  window.switchMainView('view-elections');
  const vote = state.localElection?.runoffWeek || electionWeek(state.year);
  showToast('Tu calendario electoral', `${registrationReason(state) || 'Inscripciones abiertas: elige un cargo para competir.'} ${vote ? `El conteo se abre automáticamente al llegar a la semana ${vote}.` : ''}`);
}

export function watchAvailability(getState) {
  let pending = false;
  document.addEventListener('pointerdown', event => {
    const button = event.target.closest?.('button:disabled');
    if (button) showToast('Requisito pendiente', reasonFor(getState(), button), 'warning');
  }, true);
  const observer = new MutationObserver(records => {
    if (pending || !records.some(record => record.type === 'attributes' || [...record.addedNodes].some(node => node.nodeType === 1 && !node.classList.contains('unavailable-reason')))) return;
    pending = true;
    queueMicrotask(() => { pending = false; renderAvailability(getState()); });
  });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
  renderAvailability(getState());
}
