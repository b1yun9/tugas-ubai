const KEY = 'inv-lab-grim-v2';
const THEME_KEY = 'inv-lab-theme';
const $ = id => document.getElementById(id);
let state = { lab: '', categories: [], items: [] };

const ICONS = {
  'PC / Komputer': 'bi-pc-display', 'Router': 'bi-router-fill', 'Switch': 'bi-diagram-3-fill',
  'Access Point': 'bi-wifi', 'Server': 'bi-server', 'Kabel & Tools': 'bi-plug-fill',
  'Perangkat Lain': 'bi-cpu-fill'
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function load(reset) {
  const saved = !reset && localStorage.getItem(KEY);
  if (saved) {
    state = JSON.parse(saved);
    if (state.lab === 'Lab Komputer Grim') {
      state.lab = 'Lab Komputer Ubai';
      persist();
    }
  } else {
    try {
      const r = await fetch('data.json', { cache: 'no-store' });
      state = await r.json();
      persist();
      if (reset) {
        $('q').value = ''; $('fKat').value = ''; $('fKon').value = '';
        toast(`Data berhasil direset (${state.items.length} perangkat)`, 'success');
      }
    } catch (e) {
      toast('Gagal memuat data.json', 'error');
    }
  }
  $('labName').textContent = state.lab;
  fillSelects();
  render();
}

function persist() { localStorage.setItem(KEY, JSON.stringify(state)); }

function fillSelects() {
  $('fKat').innerHTML = '<option value="">Semua Kategori</option>' +
    state.categories.map(c => `<option>${esc(c)}</option>`).join('');
  $('fKategori').innerHTML = state.categories.map(c => `<option>${esc(c)}</option>`).join('');
}

function render() {
  const q = $('q').value.trim().toLowerCase();
  const kat = $('fKat').value, kon = $('fKon').value;
  const list = state.items.filter(i =>
    (!kat || i.kategori === kat) && (!kon || i.kondisi === kon) &&
    (!q || [i.nama, i.ip, i.rak].join(' ').toLowerCase().includes(q)));

  $('grid').innerHTML = list.map((i, n) => `
    <article class="card" data-id="${i.id}" style="animation-delay:${Math.min(n, 12) * 30}ms">
      <div class="card-top">
        <div class="card-ico"><i class="bi ${ICONS[i.kategori] || 'bi-cpu-fill'}"></i></div>
        <div><h3>${esc(i.nama)}</h3><small>${esc(i.kategori)}</small></div>
        <span class="badge b-${esc(i.kondisi)}">${esc(i.kondisi)}</span>
      </div>
      <div class="meta">
        <div><i class="bi bi-ethernet"></i><code>${esc(i.ip || '-')}</code></div>
        <div><i class="bi bi-bookshelf"></i>${esc(i.rak)}</div>
      </div>
      <div class="actions">
        <button class="e" data-edit="${i.id}"><i class="bi bi-pencil-square"></i> Edit</button>
        <button class="d" data-del="${i.id}"><i class="bi bi-trash3"></i> Hapus</button>
      </div>
    </article>`).join('');
  $('empty').hidden = list.length > 0;

  const c = k => state.items.filter(i => i.kondisi === k).length;
  $('stTotal').textContent = state.items.length;
  $('stBaik').textContent = c('Baik');
  $('stPerbaikan').textContent = c('Perbaikan');
  $('stRusak').textContent = c('Rusak');
  document.querySelectorAll('.stat[data-stat]').forEach(el => {
    el.classList.toggle('on', el.dataset.stat === kon);
  });
  renderSidebar(kat, kon);
}

function renderSidebar(kat, kon) {
  const countKat = k => k ? state.items.filter(i => i.kategori === k).length : state.items.length;
  const countKon = k => k ? state.items.filter(i => i.kondisi === k).length : state.items.length;
  const kats = ['', ...state.categories];
  $('sideKat').innerHTML = kats.map(k => `
    <button type="button" class="side-item${kat === k ? ' on' : ''}" data-kat="${esc(k)}">
      <i class="bi ${k ? (ICONS[k] || 'bi-cpu-fill') : 'bi-grid-fill'}"></i>
      <span class="side-name">${esc(k || 'Semua Kategori')}</span>
      <span class="side-count">${countKat(k)}</span>
    </button>`).join('');

  const kons = [
    ['', 'Semua Kondisi', 'bi-collection-fill'],
    ['Baik', 'Baik', 'bi-check-circle-fill'],
    ['Perbaikan', 'Perbaikan', 'bi-tools'],
    ['Rusak', 'Rusak', 'bi-x-octagon-fill']
  ];
  $('sideKon').innerHTML = kons.map(([v, label, ico]) => `
    <button type="button" class="side-item${kon === v ? ' on' : ''}" data-kon="${esc(v)}">
      <i class="bi ${ico}"></i>
      <span class="side-name">${label}</span>
      <span class="side-count">${countKon(v)}</span>
    </button>`).join('');
}

function syncOverlay() {
  const active = $('sidebar').classList.contains('on') || $('drawer').classList.contains('on') || !$('confirmModal').hidden;
  $('overlay').classList.toggle('on', $('sidebar').classList.contains('on') || $('drawer').classList.contains('on'));
  document.body.classList.toggle('lock', active);
}

function openSidebar() {
  closeMenu();
  $('sidebar').classList.add('on');
  $('btnSidebar').setAttribute('aria-expanded', 'true');
  syncOverlay();
}

function closeSidebar() {
  $('sidebar').classList.remove('on');
  $('btnSidebar').setAttribute('aria-expanded', 'false');
  syncOverlay();
}

function openDrawer(item) {
  closeSidebar();
  $('drawerTitle').innerHTML = item
    ? '<i class="bi bi-pencil-square"></i> Edit Alat'
    : '<i class="bi bi-pc-display"></i> Tambah Alat';
  $('fId').value = item ? item.id : '';
  $('fNama').value = item ? item.nama : '';
  $('fKategori').value = item ? item.kategori : state.categories[0];
  $('fKondisi').value = item ? item.kondisi : 'Baik';
  $('fIp').value = item ? item.ip : '';
  $('fRak').value = item ? item.rak : '';
  $('drawer').classList.add('on');
  $('drawer').setAttribute('aria-hidden', 'false');
  syncOverlay();
  setTimeout(() => $('fNama').focus(), 300);
}

function closeDrawer() {
  $('drawer').classList.remove('on');
  $('drawer').setAttribute('aria-hidden', 'true');
  syncOverlay();
}

const TOAST_ICONS = {
  success: 'bi-check-circle-fill',
  error: 'bi-x-circle-fill',
  warn: 'bi-exclamation-triangle-fill',
  info: 'bi-info-circle-fill'
};

function toast(msg, type = 'success') {
  const t = $('toast');
  const ico = TOAST_ICONS[type] || TOAST_ICONS.info;
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="bi ${ico}"></i><span>${esc(msg)}</span>`;
  requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2600);
}

function showConfirm({
  title = 'Konfirmasi',
  message = '',
  okText = 'Lanjutkan',
  okIcon = 'bi-check-lg',
  cancelText = 'Batal',
  variant = 'danger',
  icon = 'bi-exclamation-triangle-fill'
} = {}) {
  const modal = $('confirmModal');
  const btnOk = $('confirmOk');
  const btnCancel = $('confirmCancel');
  const icoWrap = $('confirmIcoWrap');
  const prevFocus = document.activeElement;

  $('confirmTitle').textContent = title;
  $('confirmMsg').textContent = message;
  btnCancel.textContent = cancelText;
  btnOk.className = `btn ${variant === 'danger' ? 'btn-danger-solid' : 'btn-primary'}`;
  btnOk.innerHTML = `<i class="bi ${esc(okIcon)}"></i> <span>${esc(okText)}</span>`;
  icoWrap.className = `modal-ico${variant === 'danger' ? '' : ' ' + variant}`;
  $('confirmIco').className = `bi ${icon}`;

  clearTimeout(showConfirm.t);
  modal.hidden = false;
  syncOverlay();
  requestAnimationFrame(() => {
    modal.classList.add('on');
    btnCancel.focus();
  });

  return new Promise(resolve => {
    const close = val => {
      modal.classList.remove('on');
      btnOk.removeEventListener('click', onOk);
      btnCancel.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey, true);
      showConfirm.t = setTimeout(() => {
        modal.hidden = true;
        syncOverlay();
        if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
        resolve(val);
      }, 180);
    };
    const onOk = () => close(true);
    const onCancel = () => close(false);
    const onBackdrop = e => { if (e.target === modal) close(false); };
    const onKey = e => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        close(false);
      }
    };
    btnOk.addEventListener('click', onOk);
    btnCancel.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey, true);
  });
}

$('form').addEventListener('submit', e => {
  e.preventDefault();
  const id = +$('fId').value;
  const data = {
    nama: $('fNama').value.trim(), kategori: $('fKategori').value, kondisi: $('fKondisi').value,
    ip: $('fIp').value.trim() || '-', rak: $('fRak').value.trim()
  };
  if (id) {
    Object.assign(state.items.find(i => i.id === id), data);
    toast('Perubahan disimpan', 'success');
  } else {
    data.id = Date.now();
    state.items.unshift(data); // alat baru selalu di paling atas
    $('q').value = ''; $('fKat').value = ''; $('fKon').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast('Alat ditambahkan di paling atas', 'success');
  }
  persist(); render(); closeDrawer();
});

$('grid').addEventListener('click', async e => {
  const dl = e.target.closest('[data-del]');
  if (dl) {
    const item = state.items.find(i => i.id === +dl.dataset.del);
    const name = item ? item.nama : 'alat ini';
    const ok = await showConfirm({
      title: 'Hapus Perangkat?',
      message: `Perangkat "${name}" akan dihapus dari daftar inventaris.`,
      okText: 'Ya, Hapus',
      okIcon: 'bi-trash3',
      variant: 'danger',
      icon: 'bi-trash3-fill'
    });
    if (ok) {
      state.items = state.items.filter(i => i.id !== +dl.dataset.del);
      persist(); render(); toast('Alat dihapus', 'info');
    }
    return;
  }
  const card = e.target.closest('[data-id]');
  if (card) openDrawer(state.items.find(i => i.id === +card.dataset.id));
});

document.querySelector('.stats').addEventListener('click', e => {
  const btn = e.target.closest('[data-stat]');
  if (!btn) return;
  const val = btn.dataset.stat;
  $('fKon').value = $('fKon').value === val && val ? '' : val;
  render();
});

$('btnClearFilter').onclick = () => {
  $('q').value = ''; $('fKat').value = ''; $('fKon').value = '';
  render();
};

$('btnAdd').onclick = $('btnAddFab').onclick = () => { closeMenu(); openDrawer(); };
$('btnSidebar').onclick = () => ($('sidebar').classList.contains('on') ? closeSidebar : openSidebar)();
$('btnSideClose').onclick = closeSidebar;
$('btnClose').onclick = $('btnCancel').onclick = closeDrawer;
$('overlay').onclick = () => { closeDrawer(); closeSidebar(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); closeSidebar(); } });
['q', 'fKat', 'fKon'].forEach(id => $(id).addEventListener('input', render));
$('sideKat').addEventListener('click', e => {
  const b = e.target.closest('[data-kat]');
  if (!b) return;
  $('fKat').value = b.dataset.kat;
  render();
  closeSidebar();
});
$('sideKon').addEventListener('click', e => {
  const b = e.target.closest('[data-kon]');
  if (!b) return;
  $('fKon').value = b.dataset.kon;
  render();
  closeSidebar();
});
$('btnReset').onclick = async () => {
  closeMenu();
  const ok = await showConfirm({
    title: 'Reset Data Inventaris?',
    message: 'Semua perubahan lokal akan dihapus dan data dikembalikan ke pengaturan awal (data.json).',
    okText: 'Ya, Reset Data',
    okIcon: 'bi-arrow-counterclockwise',
    variant: 'danger',
    icon: 'bi-arrow-counterclockwise'
  });
  if (ok) load(true);
};

function closeMenu() {
  $('headActions').classList.remove('on');
  $('burger').classList.remove('on');
  $('burger').setAttribute('aria-expanded', 'false');
  $('burger').innerHTML = '<i class="bi bi-list"></i>';
}
$('burger').onclick = () => {
  const on = $('headActions').classList.toggle('on');
  $('burger').classList.toggle('on', on);
  $('burger').setAttribute('aria-expanded', on);
  $('burger').innerHTML = on ? '<i class="bi bi-x-lg"></i>' : '<i class="bi bi-list"></i>';
};
document.addEventListener('click', e => { if (!e.target.closest('.topbar')) closeMenu(); });
window.addEventListener('resize', () => {
  if (innerWidth > 600) closeMenu();
  if (innerWidth > 900) closeSidebar();
});

function csvCell(v) {
  if (typeof v === 'number') return String(v);
  let s = String(v ?? '').replace(/\s+/g, ' ').trim();
  if (/^(?:[=+@]|-.+)/.test(s)) s = "'" + s; // cegah formula injection di Excel
  return '"' + s.replace(/"/g, '""') + '"';
}

function exportCsv() {
  if (!state.items.length) return toast('Tidak ada data untuk diexport', 'warn');
  const head = ['No', 'Nama Alat', 'Kategori', 'Kondisi', 'IP Address / Subnet', 'Nomor Rak / Meja'];
  const rows = [...state.items]
    .sort((a, b) => a.kategori.localeCompare(b.kategori, 'id') || a.nama.localeCompare(b.nama, 'id', { numeric: true }))
    .map((i, n) => [n + 1, i.nama, i.kategori, i.kondisi, i.ip || '-', i.rak || '-']);
  // sep=, harus di awal file (tanpa BOM) agar Excel otomatis memisah kolom & menyembunyikan baris sep=,
  const csv = 'sep=,\r\n' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const d = new Date().toISOString().slice(0, 10);
  a.download = `inventaris-${(state.lab || 'lab').toLowerCase().replace(/\s+/g, '-')}-${d}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${rows.length} data diexport ke CSV`, 'success');
}
$('btnCsv').onclick = () => { closeMenu(); exportCsv(); };

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const btn = $('btnTheme');
  btn.setAttribute('aria-pressed', String(dark));
  btn.innerHTML = dark
    ? '<i class="bi bi-sun-fill"></i> <span>Mode Terang</span>'
    : '<i class="bi bi-moon-stars-fill"></i> <span>Mode Gelap</span>';
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  applyTheme(saved || 'light');
}

$('btnTheme').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
  closeMenu();
};

async function runPreloader() {
  const el = $('preloader');
  if (!el) return load();

  const fill = $('preloaderFill');
  const pctEl = $('preloaderPct');
  const txtEl = $('preloaderText');
  const steps = [
    [25, 'Memuat konfigurasi lab...'],
    [55, 'Mengambil data perangkat...'],
    [82, 'Menyiapkan tampilan inventaris...'],
    [95, 'Hampir selesai...']
  ];

  let pct = 0;
  const start = performance.now();
  const minDuration = 2800;

  const timer = setInterval(() => {
    const elapsed = performance.now() - start;
    const target = Math.min(95, Math.round((elapsed / minDuration) * 95));
    if (target > pct) {
      pct = target;
      fill.style.width = pct + '%';
      pctEl.textContent = pct + '%';
      const step = [...steps].reverse().find(([p]) => pct >= p);
      if (step) txtEl.textContent = step[1];
    }
  }, 60);

  await Promise.all([
    load(),
    new Promise(r => setTimeout(r, minDuration))
  ]);

  clearInterval(timer);
  fill.style.width = '100%';
  pctEl.textContent = '100%';
  txtEl.textContent = 'Siap digunakan!';

  setTimeout(() => {
    el.classList.add('done');
    document.body.classList.remove('preloading');
    setTimeout(() => { el.hidden = true; }, 500);
  }, 250);
}

initTheme();
runPreloader();
