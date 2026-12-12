const fs = require('node:fs');
const path = require('node:path');
const config = require('../src/config');
const file = path.resolve(process.env.SETTINGS_FILE || 'database/settings.json');
const defaults = { prefix: config.prefix, mode: 'public', sudo: [], decor: false };
let state = defaults;
if (fs.existsSync(file)) {
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!saved || typeof saved.prefix !== 'string' || !saved.prefix.length || saved.prefix.length > 5 || /\s/.test(saved.prefix) || !['public','private','inbox','groups'].includes(saved.mode) || !Array.isArray(saved.sudo) || !saved.sudo.every(n => typeof n === 'string' && /^\d{7,15}$/.test(n)) || typeof saved.decor !== 'boolean') throw new Error('Invalid settings file; repair it before starting.');
  state = { prefix: saved.prefix, mode: saved.mode, sudo: [...saved.sudo], decor: saved.decor };
}
config.prefix = state.prefix;
function get() { return { ...state, sudo: [...state.sudo] }; }
function update(patch) {
  const next = { ...state, ...patch };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(temp, file);
  state = next;
  config.prefix = state.prefix;
  return get();
}
module.exports = { get, update };
