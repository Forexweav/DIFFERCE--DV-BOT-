const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'database', 'status.json');
const recentMessages = new Map();
const maxCachedMessages = 200;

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

function getSettings() {
  const data = load();
  data.autoview ||= false;
  data.autoreact ||= false;
  data.autoreactEmoji ||= '❤️';
  data.antidelete ||= false;
  return data;
}

function updateSettings(patch) {
  const data = { ...getSettings(), ...patch };
  save(data);
  return data;
}

function cacheMessage(message) {
  if (!message?.key?.id || !message.message) return;
  recentMessages.set(message.key.id, {
    key: message.key,
    message: message.message,
    sender: message.key.participant || message.key.remoteJid,
    chat: message.key.remoteJid,
    savedAt: Date.now()
  });

  if (recentMessages.size > maxCachedMessages) {
    const oldest = [...recentMessages.entries()]
      .sort((a, b) => a[1].savedAt - b[1].savedAt)[0];
    if (oldest) recentMessages.delete(oldest[0]);
  }
}

function getDeletedMessage(keyId) {
  return recentMessages.get(keyId) || null;
}

async function handleStatus(sock, message) {
  const settings = getSettings();
  const statusKey = message.key;

  if (settings.autoview) {
    try {
      await sock.readMessages([statusKey]);
    } catch (_) {}
  }

  if (settings.autoreact) {
    try {
      await sock.sendMessage('status@broadcast', {
        react: {
          text: settings.autoreactEmoji,
          key: statusKey
        }
      });
    } catch (_) {}
  }
}

async function handleDeletedMessage(sock, deletion) {
  const settings = getSettings();
  if (!settings.antidelete) return;

  const keys = deletion.keys || [deletion.key].filter(Boolean);
  const owner = (sock.user?.id || '').split(':')[0] + '@s.whatsapp.net';

  for (const key of keys) {
    const saved = getDeletedMessage(key.id);
    if (!saved) continue;

    const sender = saved.sender.split('@')[0];
    const notice = `*Deleted message detected*\nFrom: +${sender}\nChat: ${saved.chat}`;

    try {
      await sock.sendMessage(owner, { text: notice });
      await sock.sendMessage(owner, saved.message, { quoted: { key: saved.key, message: saved.message } });
    } catch (_) {}

    recentMessages.delete(key.id);
  }
}

module.exports = {
  getSettings,
  updateSettings,
  cacheMessage,
  getDeletedMessage,
  handleStatus,
  handleDeletedMessage
};
