const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'database', 'groups.json');

function load() {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    return {};
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function getGroup(chat) {
  const data = load();
  data[chat] ||= {
    welcome: false,
    goodbye: false,
    welcomeText: 'Welcome @user to *{group}*! You are member {count}.',
    goodbyeText: 'Goodbye @user. {group} will miss you.'
  };
  return data[chat];
}

function updateGroup(chat, patch) {
  const data = load();
  data[chat] = { ...getGroup(chat), ...patch };
  save(data);
  return data[chat];
}

function mentionedJids(message) {
  const context = message.message?.extendedTextMessage?.contextInfo;
  return context?.mentionedJid || [];
}

function firstMention(message, args) {
  const mentioned = mentionedJids(message);
  if (mentioned.length) return mentioned[0];

  const raw = (args[0] || '').replace(/^@/, '').replace(/\+/g, '');
  if (!/^\d{7,15}$/.test(raw)) return null;
  return raw + '@s.whatsapp.net';
}

async function senderIsAdmin(sock, chat, sender) {
  const metadata = await sock.groupMetadata(chat);
  const participant = metadata.participants.find(item => item.id === sender);
  return Boolean(participant?.admin);
}

async function botIsAdmin(sock, chat) {
  const botId = (sock.user?.id || '').split(':')[0] + '@s.whatsapp.net';
  const metadata = await sock.groupMetadata(chat);
  const participant = metadata.participants.find(item => item.id === botId);
  return Boolean(participant?.admin);
}

function fillTemplate(text, values) {
  return String(text || '')
    .replaceAll('@user', '@' + values.user)
    .replaceAll('{group}', values.group)
    .replaceAll('{count}', String(values.count));
}

module.exports = {
  getGroup,
  updateGroup,
  mentionedJids,
  firstMention,
  senderIsAdmin,
  botIsAdmin,
  fillTemplate
};
