// scripts/ui.js
import {
  initWithSeed, all, create, update, remove,
  replaceAll, appendMany, clear, exportJson
} from './state.js';
import * as search from './search.js';
import * as validators from './validators.js';

// Element References
const form = document.getElementById('record-form');
const descInput = document.getElementById('desc');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const newCategoryField = document.getElementById('new-category-field');
const newCategoryInput = document.getElementById('new-category');
const dateInput = document.getElementById('date');
const saveBtn = document.getElementById('save-btn');
const formError = document.getElementById('form-error');
const generalMessage = document.getElementById('general-message');
const tbody = document.getElementById('records-table-body');
const noRecordsMsg = document.getElementById('no-records-message');
const searchInput = document.getElementById('search-input');
const searchIgnoreCase = document.getElementById('search-ignore-case');
const sortSelect = document.getElementById('sort-select');
const clearAllBtn = document.getElementById('clear-all');
const importBtn = document.getElementById('import-json-btn');
const importFile = document.getElementById('import-json-file');
const exportBtn = document.getElementById('export-json-btn');
const statsContainer = document.getElementById('stats-container');
const chartMessage = document.getElementById('chart-message');

// States
let editingId = null;
let compiledSearch = null;
let spendingPieChart = null;

// Seed Loader
async function preloadSeedIfEmpty() {
  const recs = all();
  if (!recs || recs.length === 0) {
    try {
      const r = await fetch('../seed.json').catch(() => fetch('./seed.json'));
      if (!r || !r.ok) return;
      const seed = await r.json();
      initWithSeed(seed);
    } catch {}
  }
}
await preloadSeedIfEmpty();

// UI Helpers
function showMessage(msg, isError = false, target = 'general') {
  const el = target === 'form' ? formError : generalMessage;
  el.textContent = msg;
  el.style.color = isError ? 'var(--danger)' : 'green';
  setTimeout(() => { formError.textContent = ''; generalMessage.textContent = ''; }, 5000);
}

function resetForm() {
  form.reset();
  editingId = null;
  saveBtn.textContent = 'Save';
  newCategoryField.style.display = 'none';
  newCategoryInput.removeAttribute('required');
}

// Category Toggle
categorySelect.addEventListener('change', () => {
  if (categorySelect.value === 'Other') {
    newCategoryField.style.display = 'block';
    newCategoryInput.setAttribute('required', 'required');
  } else {
    newCategoryField.style.display = 'none';
    newCategoryInput.removeAttribute('required');
    newCategoryInput.value = '';
  }
});

// Form Submit (Create / Update)
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    description: descInput.value,
    amount: amountInput.value,
    category: categorySelect.value === 'Other'
      ? (newCategoryInput.value || 'Other')
      : categorySelect.value,
    date: dateInput.value
  };

  const res = editingId ? update(editingId, payload) : create(payload);
  if (!res.ok) {
    showMessage(Object.values(res.errors || { fail: 'Error saving record' }).join(' '), true, 'form');
    return;
  }

  showMessage(editingId ? 'Record updated.' : 'Record saved.');
  resetForm();
  renderRecords();
});

// Edit/Delete
function startEdit(id) {
  const r = all().find(x => String(x.id) === String(id));
  if (!r) return showMessage('Record not found', true);

  editingId = r.id;
  descInput.value = r.description;
  amountInput.value = String(r.amount);
  dateInput.value = r.date;

  const found = Array.from(categorySelect.options).some(o => o.value === r.category);
  if (found) {
    categorySelect.value = r.category;
    newCategoryField.style.display = 'none';
  } else {
    categorySelect.value = 'Other';
    newCategoryField.style.display = 'block';
    newCategoryInput.value = r.category;
  }
  saveBtn.textContent = 'Update';
  descInput.focus();
  document.getElementById('add-edit').scrollIntoView({ behavior: 'smooth' });
}

function handleDelete(id) {
  if (!confirm('Delete this record?')) return;
  const res = remove(id);
  showMessage(res.ok ? 'Record deleted.' : 'Delete failed.', !res.ok);
  renderRecords();
}

// Filtering and Sorting
function applyFilters(records) {
  if (compiledSearch) records = records.filter(r => search.recordMatches(r, compiledSearch));
  const sortVal = sortSelect.value || 'date_desc';
  records.sort((a, b) => {
    if (sortVal.startsWith('date')) return sortVal.endsWith('_asc') ? new Date(a.date) - new Date(b.date) : new Date(b.date) - new Date(a.date);
    if (sortVal.startsWith('amount')) return sortVal.endsWith('_asc') ? a.amount - b.amount : b.amount - a.amount;
    if (sortVal.startsWith('desc')) return sortVal.endsWith('_az')
      ? a.description.localeCompare(b.description)
      : b.description.localeCompare(a.description);
    return 0;
  });
  return records;
}

// Table Render
function renderRecords() {
  const records = applyFilters(all());
  tbody.innerHTML = '';

  if (!records.length) {
    noRecordsMsg.style.display = 'block';
    renderAllCharts();
    renderStats();
    return;
  }

  noRecordsMsg.style.display = 'none';
  records.forEach(r => {
    const tr = document.createElement('tr');
    ['description', 'amount', 'category', 'date'].forEach(k => {
      const td = document.createElement('td');
      td.innerHTML = search.highlight(String(r[k]), compiledSearch);
      tr.appendChild(td);
    });

    const tdAction = document.createElement('td');
    const editBtn = Object.assign(document.createElement('button'), { textContent: 'Edit' });
    const delBtn = Object.assign(document.createElement('button'), { textContent: 'Delete', className: 'danger' });
    editBtn.addEventListener('click', () => startEdit(r.id));
    delBtn.addEventListener('click', () => handleDelete(r.id));
    tdAction.append(editBtn, delBtn);
    tr.appendChild(tdAction);
    tbody.appendChild(tr);
  });

  renderAllCharts();
  renderStats();
}

// Search, Sort, Clear
let searchTimer = null;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const pattern = searchInput.value.trim();
    const flags = searchIgnoreCase.checked ? 'i' : '';
    compiledSearch = search.compileRegex(pattern, flags);
    if (pattern && !compiledSearch) showMessage('Invalid regex pattern.', true);
    renderRecords();
  }, 200);
});
sortSelect.addEventListener('change', renderRecords);
clearAllBtn.addEventListener('click', () => {
  if (confirm('Remove ALL records?')) {
    clear();
    showMessage('All records cleared.');
    renderRecords();
  }
});

// Export & Import
exportBtn.addEventListener('click', () => {
  const json = exportJson();
  if (!json) return showMessage('No records to export!', true);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: 'studentfinance.json' });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showMessage('Export complete.');
});

importBtn.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', e => {
  const f = e.target.files[0];
  if (!f || !f.name.toLowerCase().endsWith('.json')) return showMessage('Select a valid .json file', true);
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!Array.isArray(parsed)) throw new Error('Invalid format');
      const mapped = parsed.map(r => ({
        id: r.id || `txn_${Date.now()}${Math.random() * 1000}`,
        description: (r.description || '').trim(),
        amount: Number(r.amount) || 0,
        category: r.category || 'Other',
        date: r.date || new Date().toISOString().substring(0, 10),
        createdAt: r.createdAt || new Date().toISOString(),
        updatedAt: r.updatedAt || new Date().toISOString()
      }));
      const append = confirm('Append imported records? OK = append, Cancel = replace all.');
      append ? appendMany(mapped) : replaceAll(mapped);
      showMessage(`Imported ${mapped.length} records.`);
      renderRecords();
    } catch {
      showMessage('Failed to parse JSON file.', true);
    } finally { e.target.value = ''; }
  };
  reader.readAsText(f);
});

// Chart
function getChartColors(n) {
  const colors = [
    'rgba(255,99,132,0.7)','rgba(54,162,235,0.7)','rgba(255,206,86,0.7)',
    'rgba(75,192,192,0.7)','rgba(153,102,255,0.7)','rgba(255,159,64,0.7)'
  ];
  return Array.from({ length: n }, (_, i) => colors[i % colors.length]);
}
function destroyChart(c) { if (c) try { c.destroy(); } catch {} return null; }

function preparePieData() {
  const map = {};
  all().forEach(r => {
    const cat = r.category || 'Uncategorized';
    map[cat] = (map[cat] || 0) + (Number(r.amount) || 0);
  });
  const labels = Object.keys(map);
  const data = labels.map(l => map[l]);
  return { labels, data, count: labels.length };
}
function renderPieChart() {
  const { labels, data, count } = preparePieData();
  const ctx = document.getElementById('spendingPieChart').getContext('2d');
  spendingPieChart = destroyChart(spendingPieChart);
  if (!count) return;
  spendingPieChart = new Chart(ctx, {
    type: 'pie',
    data: { labels, datasets: [{ data, backgroundColor: getChartColors(count) }] },
    options: { maintainAspectRatio: false }
  });
}
function renderAllCharts() {
  const recs = all();
  if (!recs.length) {
    chartMessage.textContent = 'No records for charts.';
    spendingPieChart = destroyChart(spendingPieChart);
    return;
  }
  chartMessage.textContent = `Analyzing ${recs.length} records...`;
  renderPieChart();
}

// Stats
function renderStats() {
  const recs = all();
  if (!recs.length) return statsContainer.innerHTML = '<p class="muted">No stats yet</p>';
  const total = recs.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const avg = total / recs.length;
  const byCat = {};
  recs.forEach(r => byCat[r.category] = (byCat[r.category] || 0) + Number(r.amount));
  const top = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a])[0];
  const lastUpdated = recs.reduce((d, r) => r.updatedAt > d ? r.updatedAt : d, recs[0].updatedAt);
  statsContainer.innerHTML = `
    <div><strong>Total:</strong> $${total.toFixed(2)}</div>
    <div><strong>Average:</strong> $${avg.toFixed(2)}</div>
    <div><strong>Top category:</strong> ${top}</div>
    <div><strong>Records:</strong> ${recs.length}</div>
    <div><strong>Last updated:</strong> ${lastUpdated}</div>
  `;
}

// Initial Render
renderRecords();

// Navigation
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => showPage(btn.dataset.target));
});
function showPage(id) {
  document.querySelectorAll('.page').forEach(s => s.classList.toggle('active', s.id === id));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.target === id));
  const liveRegion = document.getElementById('general-message');
  if (liveRegion) liveRegion.textContent = `Switched to ${id.replace('-', ' ')} page`;
}
document.addEventListener('DOMContentLoaded', () => showPage('view-records'));

// Settings
const darkModeToggle = document.getElementById('dark-mode-toggle');
const settingsMessage = document.getElementById('settings-message');
const clearBtn = document.getElementById('clear-btn');

document.addEventListener('DOMContentLoaded', () => {
  const theme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  darkModeToggle.checked = theme === 'dark';
});
darkModeToggle.addEventListener('change', () => {
  const theme = darkModeToggle.checked ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  settingsMessage.textContent = `Theme switched to ${theme} mode`;
});
clearBtn.addEventListener('click', () => {
  if (confirm('Delete all records?')) {
    localStorage.removeItem('records');
    settingsMessage.textContent = 'All records cleared';
    location.reload();
  }
});
