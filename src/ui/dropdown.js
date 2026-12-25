import { esc } from '../lib/util.js';

export function enhanceSelects(){
  document.querySelectorAll('.bar select, .filters select').forEach(sel => {
    let w = sel.closest('.dd');
    if (!w){
      w = document.createElement('div'); w.className = 'dd';
      sel.parentNode.insertBefore(w, sel); w.appendChild(sel);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn';
      btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<span class="lbl"></span><span class="chev" aria-hidden="true"></span>';
      const menu = document.createElement('div'); menu.className = 'dd-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true;
      w.append(btn, menu);
      btn.addEventListener('click', e => { e.stopPropagation(); w.classList.contains('open') ? closeDD() : openDD(w); });
      btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); openDD(w); } });
      menu.addEventListener('click', e => { const o = e.target.closest('.dd-opt'); if (!o) return; e.stopPropagation(); pickDD(w, o.dataset.v); });
      menu.addEventListener('keydown', e => {
        const opts = [...menu.querySelectorAll('.dd-opt')], i = opts.indexOf(document.activeElement);
        if (e.key === 'ArrowDown'){ e.preventDefault(); (opts[i + 1] || opts[0]).focus(); }
        else if (e.key === 'ArrowUp'){ e.preventDefault(); (opts[i - 1] || opts[opts.length - 1]).focus(); }
        else if (e.key === 'Escape'){ closeDD(); btn.focus(); }
        else if (e.key === 'Tab') closeDD();
      });
    }
    syncDD(w);
  });
}
function syncDD(w){
  const sel = w.querySelector('select'), btn = w.querySelector('.dd-btn');
  w.hidden = sel.hidden; w.style.display = sel.hidden ? 'none' : '';
  const o = sel.options[sel.selectedIndex];
  btn.querySelector('.lbl').textContent = o ? o.textContent.replace(': any', '') : '';
  btn.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
  w.classList.toggle('on', w.closest('.filters') != null && !!sel.value);
}
function openDD(w){
  closeDD();
  const sel = w.querySelector('select'), menu = w.querySelector('.dd-menu');
  menu.innerHTML = [...sel.options].map(o => `<button type="button" class="dd-opt" role="option" data-v="${esc(o.value)}" aria-selected="${o.value === sel.value}">${esc(o.textContent)}</button>`).join('');
  menu.hidden = false; w.classList.add('open'); w.querySelector('.dd-btn').setAttribute('aria-expanded', 'true');
  const r = w.getBoundingClientRect(); w.classList.toggle('right', r.left + 220 > window.innerWidth);
  (menu.querySelector('[aria-selected=true]') || menu.querySelector('.dd-opt')).focus();
}
function closeDD(){
  document.querySelectorAll('.dd.open').forEach(w => { w.classList.remove('open'); w.querySelector('.dd-menu').hidden = true; w.querySelector('.dd-btn').setAttribute('aria-expanded', 'false'); });
}
function pickDD(w, v){
  const sel = w.querySelector('select'); closeDD(); w.querySelector('.dd-btn').focus();
  if (sel.value !== v){ sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  syncDD(w);
}
document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDD(); });
