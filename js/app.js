const STORAGE_KEY = 'todo-super-plus';
const ARCHIVE_KEY = 'todo-super-plus-archive';
const ruledArea = document.getElementById('ruled-area');
const newItemInput = document.getElementById('new-item');
const ripBtn = document.getElementById('rip-btn');
const notebook = document.getElementById('notebook');
const page = document.getElementById('page');
const ripWipe = document.getElementById('rip-wipe');
const pageDateEl = document.getElementById('page-date');
const soundBtn = document.getElementById('sound-btn');
const undoBtn = document.getElementById('undo-btn');
const downloadBtn = document.getElementById('download-btn');
let todos = [];
let soundEnabled = true;
let previousTodos = null;
init();
function init() {
loadFromStorage();
renderAll();
setPageDate();
bindEvents();
}
function bindEvents() {
newItemInput.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && newItemInput.value.trim()) {
addTodo(newItemInput.value.trim());
newItemInput.value = '';
}
});
ripBtn.addEventListener('click', ripPage);
soundBtn.addEventListener('click', () => {
soundEnabled = !soundEnabled;
soundBtn.textContent = soundEnabled ? 'SND:ON' : 'SND:OFF';
soundBtn.classList.toggle('muted', !soundEnabled);
});
undoBtn.addEventListener('click', undoRip);
downloadBtn.addEventListener('click', downloadArchive);
}
function addTodo(text) {
const todo = {
id: Date.now() + Math.random(),
text: text,
done: false,
seed: Math.random()
};
todos.push(todo);
saveToStorage();
renderItem(todo, true);
}
function toggleTodo(id) {
const todo = todos.find(t => t.id === id);
if (!todo) return;
todo.done = !todo.done;
saveToStorage();
const el = document.querySelector(`[data-id="${id}"]`);
if (!el) return;
if (todo.done) {
el.classList.add('done');
addJaggedCrossOut(el);
archiveCompleted(todo.text);
} else {
el.classList.remove('done');
const svg = el.querySelector('.cross-out-svg');
if (svg) svg.remove();
}
}
function deleteTodo(id) {
const el = document.querySelector(`[data-id="${id}"]`);
if (el) {
el.style.transition = 'opacity 0.15s steps(3), transform 0.15s steps(3)';
el.style.opacity = '0';
el.style.transform = 'translateX(20px)';
setTimeout(() => {
todos = todos.filter(t => t.id !== id);
saveToStorage();
el.remove();
}, 150);
}
}
function archiveCompleted(text) {
try {
const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]');
const now = new Date();
const m = (now.getMonth() + 1).toString().padStart(2, '0');
const d = now.getDate().toString().padStart(2, '0');
const y = now.getFullYear();
archive.push({ text: text, date: m + '/' + d + '/' + y });
localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
} catch (e) {}
}
function downloadArchive() {
try {
const archive = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]');
if (archive.length === 0) {
const orig = downloadBtn.textContent;
downloadBtn.textContent = 'NO ITEMS';
setTimeout(() => { downloadBtn.textContent = orig; }, 1500);
return;
}
let csv = 'Task,Date Completed\n';
archive.forEach(item => {
const escaped = item.text.includes(',') || item.text.includes('"') || item.text.includes('\n')
? '"' + item.text.replace(/"/g, '""') + '"' : item.text;
csv += escaped + ',' + item.date + '\n';
});
const blob = new Blob([csv], { type: 'text/csv' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
const now = new Date();
a.download = 'completed-todos-' + now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0') + '.csv';
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
URL.revokeObjectURL(url);
} catch (e) {}
}
function addJaggedCrossOut(el) {
const textEl = el.querySelector('.todo-text');
if (!textEl || textEl.querySelector('.cross-out-svg')) return;
const w = textEl.offsetWidth + 8;
const h = textEl.offsetHeight;
const lineHeight = parseFloat(getComputedStyle(textEl).lineHeight) || 24;
const numLines = Math.max(1, Math.round(h / lineHeight));
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
svg.classList.add('cross-out-svg');
svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
svg.setAttribute('preserveAspectRatio', 'none');
for (let row = 0; row < numLines; row++) {
const midY = (row + 0.5) * lineHeight;
const step = 6 + Math.floor(Math.random() * 6);
const points1 = [];
const points2 = [];
for (let x = 0; x <= w; x += step) {
const jag1 = (Math.random() - 0.5) * 8;
const jag2 = (Math.random() - 0.5) * 6;
points1.push(`${Math.round(x)},${Math.round(midY + jag1)}`);
points2.push(`${Math.round(x)},${Math.round(midY - 1 + jag2)}`);
}
const line1 = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
line1.setAttribute('points', points1.join(' '));
line1.setAttribute('fill', 'none');
line1.setAttribute('stroke', '#3a2a14');
line1.setAttribute('stroke-width', '3');
line1.setAttribute('stroke-linecap', 'square');
line1.setAttribute('stroke-linejoin', 'bevel');
const line2 = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
line2.setAttribute('points', points2.join(' '));
line2.setAttribute('fill', 'none');
line2.setAttribute('stroke', '#6a5a4a');
line2.setAttribute('stroke-width', '2');
line2.setAttribute('stroke-linecap', 'square');
line2.setAttribute('stroke-linejoin', 'bevel');
svg.appendChild(line1);
svg.appendChild(line2);
}
textEl.appendChild(svg);
}
function renderAll() {
ruledArea.innerHTML = '';
todos.forEach(todo => renderItem(todo, false));
}
function renderItem(todo, animate) {
const div = document.createElement('div');
div.className = 'todo-item' + (todo.done ? ' done' : '') + (animate ? ' entering' : '');
div.setAttribute('data-id', todo.id);
const bullet = document.createElement('span');
bullet.className = 'bullet';
bullet.textContent = '>';
const text = document.createElement('span');
text.className = 'todo-text';
text.textContent = todo.text;
const uncrossBtn = document.createElement('button');
uncrossBtn.className = 'todo-uncross';
uncrossBtn.textContent = '↩';
uncrossBtn.addEventListener('click', (e) => {
e.stopPropagation();
toggleTodo(todo.id);
});
const deleteBtn = document.createElement('button');
deleteBtn.className = 'todo-delete';
deleteBtn.textContent = 'DEL';
deleteBtn.addEventListener('click', (e) => {
e.stopPropagation();
deleteTodo(todo.id);
});
div.appendChild(bullet);
div.appendChild(text);
div.appendChild(uncrossBtn);
div.appendChild(deleteBtn);
div.addEventListener('click', () => toggleTodo(todo.id));
ruledArea.appendChild(div);
if (todo.done) {
requestAnimationFrame(() => addJaggedCrossOut(div));
}
if (animate) {
ruledArea.scrollTop = ruledArea.scrollHeight;
}
}
function ripPage() {
if (todos.length === 0) return;
if (soundEnabled) playRipSound();
undoBtn.classList.add('hidden');
notebook.classList.add('shaking');
setTimeout(() => {
notebook.classList.remove('shaking');
ripWipe.classList.remove('fade-out');
ripWipe.classList.add('wiping');
setTimeout(() => {
previousTodos = JSON.parse(JSON.stringify(todos));
todos = [];
saveToStorage();
renderAll();
setPageDate();
undoBtn.classList.remove('hidden');
ripWipe.classList.remove('wiping');
ripWipe.classList.add('fade-out');
page.classList.add('fresh');
newItemInput.focus();
setTimeout(() => {
page.classList.remove('fresh');
ripWipe.classList.remove('fade-out');
ripWipe.style.height = '';
}, 400);
}, 500);
}, 200);
}
function undoRip() {
if (!previousTodos) return;
todos = previousTodos;
previousTodos = null;
saveToStorage();
renderAll();
undoBtn.classList.add('hidden');
newItemInput.focus();
}
function playRipSound() {
try {
const ctx = new (window.AudioContext || window.webkitAudioContext)();
const dur = 0.35;
const sr = ctx.sampleRate;
const len = sr * dur;
const buf = ctx.createBuffer(1, len, sr);
const data = buf.getChannelData(0);
for (let i = 0; i < len; i++) {
const t = i / sr;
const env = Math.max(0, 1 - t / dur);
const noise = (Math.random() * 2 - 1);
const crackle = Math.random() > 0.97 ? (Math.random() - 0.5) * 3 : 0;
data[i] = (noise * 0.3 + crackle) * env * env;
}
const src = ctx.createBufferSource();
src.buffer = buf;
const hp = ctx.createBiquadFilter();
hp.type = 'highpass';
hp.frequency.value = 800;
const lp = ctx.createBiquadFilter();
lp.type = 'lowpass';
lp.frequency.value = 4000;
src.connect(hp);
hp.connect(lp);
lp.connect(ctx.destination);
src.start();
src.onended = () => ctx.close();
} catch (e) {}
}
function setPageDate() {
const now = new Date();
const m = (now.getMonth() + 1).toString().padStart(2, '0');
const d = now.getDate().toString().padStart(2, '0');
const y = now.getFullYear().toString().slice(-2);
pageDateEl.textContent = m + '/' + d + '/' + y;
}
function saveToStorage() {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
} catch (e) {}
}
function loadFromStorage() {
try {
const data = localStorage.getItem(STORAGE_KEY);
if (data) {
todos = JSON.parse(data);
if (!Array.isArray(todos)) todos = [];
}
} catch (e) {
todos = [];
}
}