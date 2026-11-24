const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'database', 'chatbot.json');

function load() {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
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
  settings.history.push({ role, content });
  if (settings.history.length > 10) settings.history = settings.history.slice(-10);
  return update(id, { history: settings.history });
}

function shouldReply(id, isGroup) {
  const settings = chat(id);
  if (!settings.enabled) return false;
  if (settings.scope === 'private' && isGroup) return false;
  if (settings.scope === 'groups' && !isGroup) return false;
  return true;
}

module.exports = { chat, setEnabled, setScope, reset, addHistory, shouldReply };
