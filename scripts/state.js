// scripts/state.js
// Manages application state and record operations

import * as storage from './storage.js';
import { validateRecord } from './validators.js';

// Utility returns current ISO timestamp
function nowIso() {
  return new Date().toISOString();
}

// In-memory records array
let records = storage.load() || [];

// Loads seed.json on first run if local storage is empty
export function initWithSeed(seedArray = []) {
  if (records.length === 0 && Array.isArray(seedArray) && seedArray.length > 0) {
    records = seedArray.map(r => ({ ...r }));
    storage.save(records);
  } else {
    records = storage.load() || [];
  }
}

//
export function all() {
  return [...records]; // return shallow copy
}

export function findById(id) {
  return records.find(r => String(r.id) === String(id));
}

// Create new record
export function create(data) {
  const prepared = {
    id: `txn_${Date.now()}${Math.floor(Math.random() * 1000)}`,
    description: String(data.description || '').trim().replace(/\s{2,}/g, ' '),
    amount: Number(String(data.amount).trim()) || 0,
    category: String(data.category || 'Other').trim(),
    date: String(data.date || new Date().toISOString().substring(0, 10)),
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  const validation = validateRecord(prepared);
  if (!validation.ok) return { ok: false, errors: validation.errors };

  records.push(prepared);
  storage.save(records);
  return { ok: true, record: prepared };
}

// Update existing record by ID
export function update(id, data) {
  const idx = records.findIndex(r => String(r.id) === String(id));
  if (idx === -1) return { ok: false, error: 'not_found' };

  const merged = { ...records[idx], ...data, updatedAt: nowIso() };

  // Clean up description formatting
  merged.description = String(merged.description || '').trim().replace(/\s{2,}/g, ' ');

  const validation = validateRecord(merged);
  if (!validation.ok) return { ok: false, errors: validation.errors };

  records[idx] = merged;
  storage.save(records);
  return { ok: true, record: merged };
}

//Delete record by ID
export function remove(id) {
  const before = records.length;
  records = records.filter(r => String(r.id) !== String(id));
  storage.save(records);
  return { ok: records.length < before };
}

// Replace all records (used for imports)
export function replaceAll(newRecords) {
  records = Array.isArray(newRecords) ? newRecords : [];
  storage.save(records);
}

//Append multiple records (used when merging imports)
export function appendMany(newRecords) {
  records = records.concat(newRecords);
  storage.save(records);
}

//Clear all records and local storage
export function clear() {
  records = [];
  storage.clearAll();
}

// Export current records as formatted JSON
export function exportJson() {
  return JSON.stringify(records, null, 2);
}
