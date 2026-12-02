const normalizeText = (value) =>
  typeof value === 'string' ? value.trim().normalize('NFC') : value;

module.exports = { normalizeText };
