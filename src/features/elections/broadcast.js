import { resetNewsroom } from '../newsroom/view.js';
import { GAME_STATE } from '../../app/state.js';
import { switchMainView } from '../../ui/navigation.js';
import { BROADCAST_MS, tallyFrame } from './broadcast-rules.js';
import { element } from '../../shared/dom.js';

let activeTimer;
const number = value => value.toLocaleString('es-CL');

export function replayBroadcast() {
  if (GAME_STATE.lastBroadcast) showElectionBroadcast(GAME_STATE.lastBroadcast);
}

export function showElectionBroadcast(report) {
  GAME_STATE.lastBroadcast = report;
  element('replay-broadcast').classList.remove('hidden');
  const dialog = element('election-tv');
  if (dialog.open) return;
  const rows = element('tv-rows');
  let timer;
  const desk = element('tv-office');
  desk.classList.add('hidden');
  desk.onclick = () => { dialog.close(); switchMainView('view-office'); };
  const pause = element('tv-pause');
  const finish = element('tv-finish');
  let elapsed = 0;
  let started = performance.now();
  let paused = false;
  let complete = false;
  element('tv-title').textContent = report.title;
  element('tv-result').textContent = '';
  pause.textContent = 'Pausar';
  pause.disabled = false;
  finish.textContent = 'Ver resultado ahora';

  function paint() {
    const tick = complete ? BROADCAST_MS : elapsed + (paused ? 0 : performance.now() - started);
    const { total, progress, rows: frame, units } = tallyFrame(report.candidates, tick, report.units);
    const done = tick >= BROADCAST_MS;
    const count = Math.floor(progress * 100);
    element('tv-progress').value = count;
    const leaders = [...frame].sort((a, b) => b.counted - a.counted);
    const closeRace = leaders.length > 1 && total > 0 && (leaders[0].counted - leaders[1].counted) / total < 0.03;
    element('tv-anchor-line').textContent = done ? 'Clara Fuentes: las cifras ya están sobre la mesa. Ahora empieza la tarea de cumplir lo prometido. Revisemos el resultado.' : paused ? 'Clara Fuentes: hacemos una pausa en la señal. Los números de esta pantalla esperan contigo.' : progress < 0.15 ? 'Clara Fuentes: buenas noches, Chile. Hay café en la mesa y muchas miradas en las urnas. ¡Comienza el conteo! Los primeros datos todavía no deciden nada.' : closeRace ? 'Clara Fuentes: la diferencia es estrecha. Aquí nadie guarda la calculadora todavía: faltan mesas por llegar.' : `Clara Fuentes: ${leaders[0]?.name ?? 'La candidatura puntera'} encabeza este parcial. Ojo: una tendencia todavía no es un resultado final.`;
    element('tv-status').textContent = done ? '100 % escrutado · resultado final'
      : `${count} % escrutado · ${number(total)} votos · ${Math.ceil((BROADCAST_MS - tick) / 1000)} s`;
    rows.replaceChildren(...frame.map(row => {
      const article = document.createElement('article');
      article.className = 'rounded-lg bg-slate-800 p-2';
      const label = document.createElement('p');
      label.className = 'flex justify-between gap-3 text-sm font-bold';
      const name = document.createElement('span');
      name.textContent = row.name;
      const share = document.createElement('span');
      share.textContent = `${(100 * row.share).toLocaleString('es-CL', { maximumFractionDigits: 2 })} % · ${number(row.counted)}`;
      label.append(name, share);
      const bar = document.createElement('progress');
      bar.max = 100;
      bar.value = 100 * row.share;
      bar.className = `w-full h-2 ${row.player ? 'accent-cyan-400' : 'accent-indigo-400'}`;
      bar.setAttribute('aria-label', `Porcentaje de ${row.name}`);
      article.append(label, bar);
      return article;
    }));
    element('tv-units').textContent = units.map(unit => `${unit.name}: ${number(unit.counted)} / ${number(unit.votes)}`).join(' · ');
    if (done) {
      complete = true;
      clearInterval(timer);
      pause.disabled = true;
      finish.textContent = 'Cerrar transmisión';
      element('tv-result').textContent = [report.summary, ...(report.otherResults ?? [])].join('\n');
      desk.classList.toggle('hidden', !report.won || (report.owner && report.owner !== GAME_STATE.player.name) || !GAME_STATE.player.officeId);
    }
  }

  pause.onclick = () => {
    if (complete) return;
    if (paused) started = performance.now();
    else elapsed += performance.now() - started;
    paused = !paused;
    pause.textContent = paused ? 'Reanudar' : 'Pausar';
    paint();
  };
  finish.onclick = () => {
    if (complete) dialog.close();
    else { complete = true; paint(); }
  };
  dialog.onclose = () => { if (!dialog.open) clearInterval(timer); };
  dialog.showModal();
  paint();
  timer = setInterval(paint, 400);
  activeTimer = timer;
}


export function resetBroadcast() {
  resetNewsroom();
  clearInterval(activeTimer);
  element('election-tv').close();
}
