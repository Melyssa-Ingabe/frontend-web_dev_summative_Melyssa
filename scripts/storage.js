// scripts/storage.js

export const KEY = 'student_finance_v1';

export const clearAll = () => {
  localStorage.removeItem(KEY);
};

export const save = (data) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Storage save error', e);
    return false;
  }
};

export const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Storage load error', e);
    return [];
  }
};
