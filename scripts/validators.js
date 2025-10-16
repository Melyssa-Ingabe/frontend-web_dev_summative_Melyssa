// scripts/validators.js

// Common regex patterns
export const patterns = {
  description: /^(.|\s){3,100}$/,         // 3–100 chars
  amount: /^(0|[1-9]\d*)(\.\d{1,2})?$/,   // valid number (2 decimals max)
  date: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, // YYYY-MM-DD
  category: /^[A-Za-z]+(?:[ -][A-Za-z]+)*$/ // letters/spaces/hyphens
};

// Extra advanced regex
export const advanced = {
  duplicateWord: /\b(\w+)\s+\1\b/i // detects repeated words
};

// Record validation
export function validateRecord(record) {
  const errors = {};
  const desc = (record.description || '').trim().replace(/\s{2,}/g, ' ');

  // Description
  if (!desc || desc.length < 3 || desc.length > 100)
    errors.description = 'Description must be 3–100 chars.';

  // Amount
  if (!patterns.amount.test(String(record.amount)))
    errors.amount = 'Invalid amount (max 2 decimals).';

  // Date
  if (!patterns.date.test(String(record.date)))
    errors.date = 'Invalid date (YYYY-MM-DD).';

  // Category
  if (!patterns.category.test(String(record.category || '')))
    errors.category = 'Invalid category (letters/spaces only).';

  return { ok: Object.keys(errors).length === 0, errors, cleaned: { ...record, description: desc } };
}
