import { $ } from '../lib/util.js';

const MK = 'plates-mode';
function applyMode(b){ document.documentElement.classList.toggle('dark', b); $('#mode').textContent = b ? 'Light' : 'Dark'; $('#mode').setAttribute('aria-pressed', b); }
let brown = false; try { brown = localStorage.getItem(MK) === 'dark'; } catch {}
applyMode(brown);
$('#mode').addEventListener('click', () => { brown = !brown; applyMode(brown); try { localStorage.setItem(MK, brown ? 'dark' : 'light'); } catch {} });
