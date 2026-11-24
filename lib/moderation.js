const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'database', 'moderation.json');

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

function group(chat) {
  const data = load();
  data[chat] ||= { antilink: false, bannedWords: [], warnings: {} };
  return data[chat];
}

function update(chat, patch) {
  const data = load();
  data[chat] = { ...group(chat), ...patch };
  save(data);
  return data[chat];
}

function setAntilink(chat, state) {
  return update(chat, { antilink: state === 'on' });
}

function addWord(chat, word) {
  const settings = group(chat);
  const words = new Set(settings.bannedWords.map(item => item.toLowerCase()));
  words.add(word.toLowerCase());
  return update(chat, { bannedWords: [...words] });
}

function removeWord(chat, word) {
  const settings = group(chat);
  return update(chat, { bannedWords: settings.bannedWords.filter(item => item.toLowerCase() !== word.toLowerCase()) });
}

function messageText(message) {
  return message.message?.conversation || message.message?.extendedTextMessage?.text || '';
}

function hasLink(text) {
  return /https?:\/\/|www\./i.test(text);
}

function bannedWord(text, words) {
  const lower = text.toLowerCase();
  return words.find(word => lower.includes(word.toLowerCase())) || null;
}

function addWarning(chat, user) {
  const settings = group(chat);
  settings.warnings[user] = (settings.warnings[user] || 0) + 1;
  update(chat, { warnings: settings.warnings });
  return settings.warnings[user];
}

function getWarnings(chat, user) {
  return group(chat).warnings[user] || 0;
}

function resetWarnings(chat, user) {
  const settings = group(chat);
  delete settings.warnings[user];
  update(chat, { warnings: settings.warnings });
}

module.exports = {
  group,
  setAntilink,
  addWord,
  removeWord,
  messageText,
  hasLink,
  bannedWord,
  addWarning,
  getWarnings,
  resetWarnings
};
