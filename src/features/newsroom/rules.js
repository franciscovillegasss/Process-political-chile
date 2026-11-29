import { hash } from '../../shared/random.js';

export const newsWeek = state => state.year * 52 + state.week;
const PRIORITY = { election: 3, law: 2, country: 1 };
const OPENINGS = {
  election: ['Chile votó. Las urnas hablaron; ahora toca escuchar los números.', 'Se cerraron las mesas y se abrió una nueva etapa. Aquí están los resultados, sin letra chica.'],
  law: ['Del debate al papel: hay una decisión que empieza a cambiar las reglas.', 'Hoy el Congreso deja un titular. La pregunta de mañana será cómo se aplica.'],
  country: ['Hacemos una pausa: hay una noticia que merece tu atención.', 'Vamos con una información que mueve la agenda del país.'],
};

export function anchorScript(item) {
  const lines = OPENINGS[item.kind];
  return `Soy Clara Fuentes y esto es País en Directo. ${lines[hash(item.id) % lines.length]}`;
}

export function publishBulletin(state, item) {
  const newsroom = state.newsroom;
  if (!newsroom || !PRIORITY[item.kind] || [...newsroom.pending, ...newsroom.history].some(row => row.id === item.id)) return false;
  newsroom.pending.push({ ...item, week: newsWeek(state) });
  newsroom.pending = newsroom.pending.slice(-6);
  return true;
}

// A single edition gathers simultaneous headlines instead of stacking dialogs.
export function takeEdition(state, automatic = false) {
  const newsroom = state.newsroom;
  if (automatic && (!newsroom.automatic || newsroom.lastShown === newsWeek(state))) return null;
  if (!newsroom.pending.length) return automatic ? null : newsroom.history[0] ? { lead: newsroom.history[0], others: [] } : null;
  const items = [...newsroom.pending].sort((a, b) => Number(b.week === newsWeek(state)) - Number(a.week === newsWeek(state)) || PRIORITY[b.kind] - PRIORITY[a.kind] || b.week - a.week);
  newsroom.pending = [];
  newsroom.history = [...items, ...newsroom.history].slice(0, 32);
  newsroom.lastShown = newsWeek(state);
  return { lead: items[0], others: items.slice(1) };
}

export function validateNewsroom(state) {
  const room = state.newsroom;
  const now = newsWeek(state);
  const valid = item => item && Object.hasOwn(PRIORITY, item.kind) && ['id','headline','body','impact'].every(key => typeof item[key] === 'string' && item[key].length <= 4000) &&
    item.id.length > 0 && Number.isSafeInteger(item.week) && item.week >= 0 && item.week <= now;
  if (typeof room.automatic !== 'boolean' || !Number.isSafeInteger(room.lastShown) || room.lastShown > now || room.lastShown < -1 ||
      room.pending.length > 6 || room.history.length > 32 || ![...room.pending, ...room.history].every(valid) ||
      new Set([...room.pending, ...room.history].map(item => item.id)).size !== room.pending.length + room.history.length) throw new Error('Noticiero inválido');
}
