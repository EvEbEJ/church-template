const giving = require('../data/giving.json');

const urlFields = [
  ['givingUrl', (data) => data],
  ['manageGivingUrl', (data) => data],
  ['transparency.reportUrl', (data) => data.transparency],
];

function isHttpsUrl(value) {
  if (typeof value !== 'string' || value.length === 0 || value !== value.trim()) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function sanitizeGivingConfig(config, warn = console.warn) {
  const sanitized = {
    ...config,
    transparency: config.transparency ? { ...config.transparency } : config.transparency,
  };

  urlFields.forEach(([field, getParent]) => {
    const separator = field.lastIndexOf('.');
    const property = separator === -1 ? field : field.slice(separator + 1);
    const parent = getParent(sanitized);
    if (!parent || !Object.prototype.hasOwnProperty.call(parent, property)) return;

    const value = parent[property];
    if (value === '') return;
    if (!isHttpsUrl(value)) {
      delete parent[property];
      warn(`Invalid giving URL omitted: ${field} must use https.`);
    }
  });

  return sanitized;
}

const safeGiving = sanitizeGivingConfig(giving);

function getGiving(req, res) {
  res.json(safeGiving);
}

module.exports = { getGiving, isHttpsUrl, sanitizeGivingConfig };
