import { esc } from '../lib/util.js';

export function setupAC(input, source){
  input.removeAttribute('list'); input.setAttribute('autocomplete', 'off');
  const w = document.createElement('div'); w.className = 'ac';
  input.parentNode.insertBefore(w, input); w.appendChild(input);
  const menu = document.createElement('div'); menu.className = 'dd-menu ac-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true; w.appendChild(menu);
  let act = -1, opts = [], ht = 0;
  const hide = () => { menu.hidden = true; act = -1; };
  const show = () => {
    clearTimeout(ht); document.querySelectorAll('.ac-menu').forEach(m => { if (m !== menu) m.hidden = true; });
    const q = input.value.trim().toLowerCase(), all = source();
    const m = all.filter(v => v && v.toLowerCase() !== q && (!q || v.toLowerCase().includes(q)));
    opts = q ? [...m.filter(v => v.toLowerCase().startsWith(q)), ...m.filter(v => !v.toLowerCase().startsWith(q))] : m;
    opts = opts.slice(0, 60);
    if (!opts.length){ hide(); return; }
    act = -1;
    menu.innerHTML = opts.map((v, i) => { const k = v.toLowerCase().indexOf(q);
      const label = q && k >= 0 ? esc(v.slice(0, k)) + '<b>' + esc(v.slice(k, k + q.length)) + '</b>' + esc(v.slice(k + q.length)) : esc(v);
      return `<button type="button" class="dd-opt" role="option" tabindex="-1" data-i="${i}">${label}</button>`; }).join('');
    menu.hidden = false; menu.scrollTop = 0;
  };
  const pick = i => { input.value = opts[i]; hide(); input.dispatchEvent(new Event('input', { bubbles: true })); };
  const mark = () => menu.querySelectorAll('.dd-opt').forEach((o, i) => { o.classList.toggle('act', i === act); if (i === act) o.scrollIntoView({ block: 'nearest' }); });
  input.addEventListener('click', show);
  input.addEventListener('input', e => { if (e.isTrusted) show(); });
  input.addEventListener('blur', () => { ht = setTimeout(hide, 120); });
  input.addEventListener('keydown', e => {
    if (menu.hidden){ if (e.key === 'ArrowDown'){ e.preventDefault(); show(); } return; }
    if (e.key === 'ArrowDown'){ e.preventDefault(); act = (act + 1) % opts.length; mark(); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); act = (act - 1 + opts.length) % opts.length; mark(); }
    else if (e.key === 'Enter' && act >= 0){ e.preventDefault(); pick(act); }
    else if (e.key === 'Escape'){ e.stopPropagation(); hide(); }
  });
  menu.addEventListener('mousedown', e => { e.preventDefault(); const o = e.target.closest('.dd-opt'); if (o) pick(+o.dataset.i); });
}
