// Small server-side validation / sanitization helpers used by controllers.

function trimStr(value) {
  return typeof value === 'string' ? value.trim() : value;
}

function required(fields, body) {
  const missing = [];
  for (const field of fields) {
    const value = trimStr(body[field.key]);
    if (value === undefined || value === null || value === '') {
      missing.push(field.label);
    }
  }
  if (missing.length > 0) {
    return { ok: false, message: `Please fill in: ${missing.join(', ')}` };
  }
  return { ok: true };
}

function isPositiveNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0;
}

function isNonNegativeNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0;
}

function isValidDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidMobile(value) {
  return typeof value === 'string' && /^[0-9+\-\s]{7,15}$/.test(value.trim());
}

function isValidEmail(value) {
  if (!value || trimStr(value) === '') return true; // email is optional
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

module.exports = {
  trimStr,
  required,
  isPositiveNumber,
  isNonNegativeNumber,
  isValidDate,
  isValidMobile,
  isValidEmail,
};
