'use strict';

const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'database', 'chatbot.json');
const HISTORY_LIMIT = 10;
const COOLDOWN_MS = 5000;
const lastReplyAt = new Map();

function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(temp, file);
}

function chat(id) {
  const data = load();
  data[id] ||= { enabled: false, scope: 'both', history: [] };
  return data[id];
}

function update(id, patch) {
  const data = load();
  data[id] = { ...chat(id), ...patch };
  save(data);
  return data[id];
}

function setEnabled(id, state) {
  return update(id, { enabled: state === 'on' });
}

function setScope(id, scope) {
  return update(id, { scope });
}

function reset(id) {
  return update(id, { history: [] });
}

function addHistory(id, role, content) {
  const settings = chat(id);
  const history = [...settings.history, { role, content }];
  return update(id, { history: history.slice(-HISTORY_LIMIT) });
}

function shouldReply(id, isGroup) {
  const settings = chat(id);
  if (!settings.enabled) return false;
  if (settings.scope === 'private' && isGroup) return false;
  if (settings.scope === 'groups' && !isGroup) return false;

  const now = Date.now();
  const last = lastReplyAt.get(id) || 0;
  if (now - last < COOLDOWN_MS) return false;
  lastReplyAt.set(id, now);
  return true;
}

module.exports = {
  chat,
  setEnabled,
  setScope,
  reset,
  addHistory,
  shouldReply,
  HISTORY_LIMIT,
  COOLDOWN_MS
};
