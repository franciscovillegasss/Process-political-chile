export function card(title, detail, action) {
  const node = document.createElement('article');
  node.className = 'p-3 bg-stone-50 border border-stone-300 rounded space-y-1 text-xs';
  const heading = document.createElement('h4');
  heading.className = 'font-bold text-sm text-slate-900';
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.className = 'text-slate-700 whitespace-pre-line';
  paragraph.textContent = detail;
  node.append(heading, paragraph);
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'px-2 py-1 bg-blue-800 text-white rounded disabled:opacity-50';
    button.textContent = action.label;
    button.disabled = action.disabled;
    if (action.reason) button.dataset.unavailable = action.reason;
    button.onclick = action.run;
    node.append(button);
  }
  return node;
}

export const format = value => value.toLocaleString('es-CL');
export const pct = value => `${format(Number(value.toFixed(1)))} %`;
