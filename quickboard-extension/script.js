const STORE_KEY = 'quickboard_links_v1';
const SETTINGS_KEY = 'quickboard_settings_v1';
const VISITED_PREFIX = 'quickboard_visited_';

const DEFAULT_LINKS = [
  { id: crypto.randomUUID(), title: 'The New Yorker', url: 'https://www.newyorker.com', cat: 'News' },
  { id: crypto.randomUUID(), title: 'The New York Times', url: 'https://www.nytimes.com', cat: 'News' },
  { id: crypto.randomUUID(), title: 'Financial Times', url: 'https://www.ft.com', cat: 'News' },
  { id: crypto.randomUUID(), title: 'CourtListener', url: 'https://www.courtlistener.com', cat: 'Research' },
  { id: crypto.randomUUID(), title: 'Google Scholar', url: 'https://scholar.google.com', cat: 'Research' },
  { id: crypto.randomUUID(), title: 'SSRN', url: 'https://papers.ssrn.com', cat: 'Research' },
  { id: crypto.randomUUID(), title: 'JSTOR', url: 'https://www.jstor.org', cat: 'Research' },
  { id: crypto.randomUUID(), title: 'ChatGPT', url: 'https://chat.openai.com', cat: 'Tools' },
  { id: crypto.randomUUID(), title: 'GitHub', url: 'https://github.com', cat: 'Dev' }
];

const DEFAULT_SETTINGS = {
  theme: 'auto',
  openTarget: 'same',
  enableVisited: true,
  fadeOpacity: 0.5,
  showHighlight: true,
  openOnEnter: true,
  showFavicons: true
};

const $ = (sel) => document.querySelector(sel);

let links = loadLinks();
let settings = loadSettings();
applySettings();

const visitedKey = VISITED_PREFIX + todayKey();
let visitedSet = loadVisited();
cleanupVisited();

let activeCat = null;
let grid, q, chipbar;

function loadLinks(){
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_LINKS.slice();
    const arr = JSON.parse(raw);
    return Array.isArray(arr)? arr : DEFAULT_LINKS.slice();
  } catch { return DEFAULT_LINKS.slice(); }
}
function saveLinks(){ localStorage.setItem(STORE_KEY, JSON.stringify(links)); }

function loadSettings(){
  try{
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch { return { ...DEFAULT_SETTINGS }; }
}
function saveSettings(){ localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }
function applySettings(){
  document.documentElement.style.setProperty('--visitedOpacity', String(settings.fadeOpacity));
  document.body.classList.toggle('no-favicons', !settings.showFavicons);
  document.body.classList.remove('theme-light','theme-dark','theme-eink');
  if (settings.theme === 'light') document.body.classList.add('theme-light');
  else if (settings.theme === 'dark') document.body.classList.add('theme-dark');
  else if (settings.theme === 'eink') document.body.classList.add('theme-eink');
}

function todayKey(){
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}${m}${day}`;
}

function loadVisited(){
  try{
    const arr = JSON.parse(localStorage.getItem(visitedKey)) || [];
    return new Set(Array.isArray(arr)? arr : []);
  } catch { return new Set(); }
}
function persistVisited(){ localStorage.setItem(visitedKey, JSON.stringify(Array.from(visitedSet))); }
function cleanupVisited(){
  const keys = [];
  for (let i=0;i<localStorage.length;i++){
    const k = localStorage.key(i);
    if (k && k.startsWith(VISITED_PREFIX) && k !== visitedKey) keys.push(k);
  }
  keys.forEach(k => localStorage.removeItem(k));
}

function domain(u){ try { return new URL(u).hostname.replace(/^www\./,''); } catch { return u; } }
function favicon(u){ const d = domain(u); return `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent('https://' + d)}`; }

function categories(){
  const set = new Set(links.map(l => (l.cat||'').trim()).filter(Boolean));
  return Array.from(set).sort();
}

function renderChips(){
  chipbar.textContent = '';
  
  const all = document.createElement('button');
  all.className = 'chip' + (activeCat ? '' : ' active');
  all.textContent = 'All';
  all.addEventListener('click', () => { activeCat = null; render(); });
  chipbar.appendChild(all);
  
  for(const c of categories()){
    const b = document.createElement('button');
    b.className = 'chip' + (activeCat === c ? ' active' : '');
    b.textContent = c;
    b.addEventListener('click', () => { activeCat = (activeCat === c ? null : c); render(); });
    chipbar.appendChild(b);
  }
}

function filtered(){
  const term = q.value.trim().toLowerCase();
  let arr = links.slice();
  if (activeCat) arr = arr.filter(l => (l.cat||'') === activeCat);
  if (!term) return arr;
  return arr.filter(l =>
    (l.title||'').toLowerCase().includes(term) ||
    (l.url||'').toLowerCase().includes(term) ||
    (l.cat||'').toLowerCase().includes(term)
  );
}

function handleImageError(e) {
  e.target.style.display = 'none';
  e.target.parentElement.textContent = '🌐';
}

function render(){
  const items = filtered();
  grid.textContent = '';
  items.forEach((l, i) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.tabIndex = 0;
    card.dataset.id = l.id;
    if (settings.enableVisited && visitedSet.has(l.id)) card.classList.add('visited');
    
    // Build card contents securely without innerHTML
    const divFav = document.createElement('div');
    divFav.className = 'favicon';
    
    const favImg = document.createElement('img');
    favImg.className = 'fav-img';
    favImg.src = favicon(l.url);
    favImg.alt = '';
    favImg.width = 16;
    favImg.height = 16;
    favImg.addEventListener('error', handleImageError);
    
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.title = 'Visited today';
    badge.textContent = '✓';
    
    divFav.appendChild(favImg);
    divFav.appendChild(badge);

    const divMeta = document.createElement('div');
    divMeta.className = 'meta';
    
    const divTitle = document.createElement('div');
    divTitle.className = 'title';
    divTitle.textContent = l.title || '';
    
    const divUrl = document.createElement('div');
    divUrl.className = 'url';
    divUrl.textContent = domain(l.url) + (l.cat ? ' · ' + l.cat : '');
    
    divMeta.appendChild(divTitle);
    divMeta.appendChild(divUrl);

    const divSpacer = document.createElement('div');
    divSpacer.className = 'spacer';

    const divAct = document.createElement('div');
    divAct.className = 'act';
    
    const iconOpen = document.createElement('div');
    iconOpen.className = 'icon';
    iconOpen.dataset.action = 'open';
    iconOpen.title = 'Open (Enter)';
    iconOpen.textContent = '↗';
    
    const iconEdit = document.createElement('div');
    iconEdit.className = 'icon';
    iconEdit.dataset.action = 'edit';
    iconEdit.title = 'Edit';
    iconEdit.textContent = '✎';
    
    divAct.appendChild(iconOpen);
    divAct.appendChild(iconEdit);

    card.appendChild(divFav);
    card.appendChild(divMeta);
    card.appendChild(divSpacer);
    card.appendChild(divAct);

    card.addEventListener('click', (e) => {
      if (e.target.closest('.act')) return;
      handleOpen(l, e);
    });
    card.addEventListener('auxclick', (e) => {
      if (e.button === 1) { e.preventDefault(); handleOpen(l, e, {middle:true}); }
    });
    card.addEventListener('dblclick', (e) => handleOpen(l, e));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleOpen(l, e); });

    iconOpen.addEventListener('click', (e) => handleOpen(l, e));
    iconEdit.addEventListener('click', () => showEdit(l));

    grid.appendChild(card);
  });
  updateHighlight();
  renderChips();
}

function escapeHTML(s){ return (s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c])); }

function handleOpen(link, e, opts={}){
  const middle = !!opts.middle || e?.button === 1;
  const meta = e && (e.metaKey || e.ctrlKey);
  const openInNew = meta || middle || settings.openTarget === 'new';
  markVisited(link.id);
  if (openInNew) {
    window.open(link.url, '_blank');
  } else {
    location.href = link.url;
  }
}

function markVisited(id){
  if (!settings.enableVisited) return;
  if (!visitedSet.has(id)){
    visitedSet.add(id);
    persistVisited();
    const el = grid.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
    if (el) el.classList.add('visited');
  }
}

let editingId = null;

// Delay DOM event bindings until the DOM is fully loaded.
document.addEventListener('DOMContentLoaded', () => {
    grid = $('#grid');
    q = $('#q');
    chipbar = $('#chipbar');
    
    // Retrieve Dialogs and buttons
    editDialog = document.getElementById('editDialog');
    editForm = document.getElementById('editForm');
    dlgTitle = document.getElementById('dlgTitle');
    deleteBtn = document.getElementById('deleteBtn');
    cancelBtn = document.getElementById('cancelBtn');
    dlgClose = document.getElementById('dlgClose');
    
    helpDialog = document.getElementById('helpDialog');
    settingsDialog = document.getElementById('settingsDialog');
    settingsForm = document.getElementById('settingsForm');
    settingsClose = document.getElementById('settingsClose');
    settingsCancel = document.getElementById('settingsCancel');
    resetVisitedBtn = document.getElementById('resetVisitedBtn');
    
    // Initial Render
    render();

    // Attach Event Listeners
    $('#addBtn').addEventListener('click', () => showEdit(null));
    $('#importBtn').addEventListener('click', () => importJSON());
    $('#exportBtn').addEventListener('click', () => exportJSON());

    cancelBtn.addEventListener('click', () => editDialog.close());
    dlgClose.addEventListener('click', () => editDialog.close());
    deleteBtn.addEventListener('click', () => {
      links = links.filter(l => l.id !== editingId);
      saveLinks(); render();
      editDialog.close();
    });

    editForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = $('#title').value.trim();
      const url = $('#url').value.trim();
      const cat = $('#cat').value.trim();
      if (!title || !url) return;
      if (editingId){
        const idx = links.findIndex(l => l.id === editingId);
        if (idx >= 0) links[idx] = { ...links[idx], title, url, cat };
      } else {
        links.unshift({ id: crypto.randomUUID(), title, url, cat });
      }
      saveLinks(); render();
      editDialog.close();
      q.focus();
    });

    document.getElementById('helpBtn').addEventListener('click', () => helpDialog.showModal());
    document.getElementById('helpClose').addEventListener('click', () => helpDialog.close());

    $('#settingsBtn').addEventListener('click', () => {
      $('#set_theme').value = settings.theme;
      $('#set_openTarget').value = settings.openTarget;
      $('#set_enableVisited').checked = !!settings.enableVisited;
      $('#set_fadeOpacity').value = settings.fadeOpacity;
      $('#fadeVal').textContent = settings.fadeOpacity.toFixed(2);
      $('#set_showHighlight').checked = !!settings.showHighlight;
      $('#set_openOnEnter').checked = !!settings.openOnEnter;
      $('#set_showFavicons').checked = !!settings.showFavicons;
      settingsDialog.showModal();
    });

    $('#set_fadeOpacity').addEventListener('input', (e)=>{
      $('#fadeVal').textContent = Number(e.target.value).toFixed(2);
    });

    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      settings.theme = $('#set_theme').value;
      settings.openTarget = $('#set_openTarget').value;
      settings.enableVisited = $('#set_enableVisited').checked;
      settings.fadeOpacity = Number($('#set_fadeOpacity').value);
      settings.showHighlight = $('#set_showHighlight').checked;
      settings.openOnEnter = $('#set_openOnEnter').checked;
      settings.showFavicons = $('#set_showFavicons').checked;
      saveSettings(); applySettings(); render(); settingsDialog.close();
    });

    settingsClose.addEventListener('click', () => settingsDialog.close());
    settingsCancel.addEventListener('click', () => settingsDialog.close());
    resetVisitedBtn.addEventListener('click', () => { visitedSet.clear(); persistVisited(); render(); });

    document.addEventListener('keydown', (e) => {
      const isInput = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
      if (e.key === '/' || e.key.toLowerCase() === 's') { 
        if (!isInput) {
          e.preventDefault(); q.focus(); q.select(); return; 
        }
      }
      if (e.key === '?') { 
        if (!isInput) {
          e.preventDefault(); helpDialog.showModal(); return; 
        }
      }
      if (e.key.toLowerCase() === 'e') { 
        if (!isInput) {
          e.preventDefault(); showEdit(null); return; 
        }
      }
      if (/^[1-9]$/.test(e.key)) {
         if (!isInput) {
            const idx = Number(e.key) - 1; const items = filtered(); const item = items[idx];
            if (item) { e.preventDefault(); handleOpen(item, e); }
         }
      }
      if (e.key === 'Enter' && settings.openOnEnter && document.activeElement !== q && !editDialog.open && !helpDialog.open && !settingsDialog.open) {
        const first = filtered()[0]; if (first) handleOpen(first, e);
      }
    });

    q.addEventListener('keydown', (e) => { if (e.key === 'Escape') { q.blur(); } });
    q.addEventListener('input', () => {
        updateHighlight();
        render();
    });
    q.addEventListener('focus', updateHighlight);
    q.addEventListener('blur', () => { grid.querySelectorAll('.card').forEach(el => el.classList.remove('hl')); });

  // ... the rest of the events were moved inside DOMContentLoaded above.
}); // End of DOMContentLoaded

function showEdit(link){
  editingId = link?.id || null;
  const tDlgTitle = document.getElementById('dlgTitle');
  const tDeleteBtn = document.getElementById('deleteBtn');
  const tEditDialog = document.getElementById('editDialog');
  
  if (tDlgTitle) tDlgTitle.textContent = editingId? 'Edit Link' : 'Add Link';
  $('#title').value = link?.title || '';
  $('#url').value = link?.url || '';
  $('#cat').value = link?.cat || '';
  if (tDeleteBtn) tDeleteBtn.hidden = !editingId;
  if (tEditDialog) tEditDialog.showModal();
}

function exportJSON(){
  const blob = new Blob([JSON.stringify(links, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'quickboard-links.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

function importJSON(){
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'application/json';
  input.addEventListener('change', () => {
    const file = input.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const arr = JSON.parse(reader.result);
        if(Array.isArray(arr)) { links = arr; saveLinks(); render(); }
        else alert('Invalid JSON format');
      } catch(err){ alert('Failed to import: ' + err.message); }
    };
    reader.readAsText(file);
  });
  input.click();
}

function updateHighlight(){
  if (!grid) return;
  grid.querySelectorAll('.card').forEach(el => el.classList.remove('hl'));
  if (!settings.showHighlight) return;
  if (!q) return;
  const term = q.value.trim();
  if (document.activeElement === q && term !== ''){
    const first = grid.querySelector('.card');
    if (first) first.classList.add('hl');
  }
}



