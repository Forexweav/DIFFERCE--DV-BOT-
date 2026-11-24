const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'database', 'reminders.json');
const timers = new Map();
const maxTimerDelay = 2147483647;

function load() {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
}

function save(data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function parseDuration(value) {
  const match = String(value || '').toLowerCase().match(/^(\d+)(s|m|h|d)$/);
  if (!match) return null;
  const amount = Number(match[1]);
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return amount * units[match[2]];
}

function addReminder(sock, chat, sender, duration, text) {
  const reminders = load();
  const reminder = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    chat,
    sender,
    text,
    dueAt: Date.now() + duration
  };
  reminders.push(reminder);
  save(reminders);
  schedule(sock, reminder);
  return reminder;
}

function schedule(sock, reminder) {
  if (timers.has(reminder.id)) return;
  const delay = reminder.dueAt - Date.now();
  if (delay <= 0) {
    deliver(sock, reminder);
    return;
  }
  const wait = Math.min(delay, maxTimerDelay);
  const timer = setTimeout(() => {
    timers.delete(reminder.id);
    if (reminder.dueAt > Date.now()) schedule(sock, reminder);
    else deliver(sock, reminder);
  }, wait);
  timers.set(reminder.id, timer);
}

async function deliver(sock, reminder) {
  timers.delete(reminder.id);
  try {
    await sock.sendMessage(reminder.chat, {
      text: '*Reminder*\n' + reminder.text,
      mentions: [reminder.sender]
    });
  } catch (_) {}
  save(load().filter(item => item.id !== reminder.id));
}

function restoreReminders(sock) {
  for (const reminder of load()) schedule(sock, reminder);
}

function listReminders(sender) {
  return load().filter(item => item.sender === sender);
}

function removeReminder(id, sender) {
  const reminders = load();
  const reminder = reminders.find(item => item.id === id && item.sender === sender);
  if (!reminder) return false;
  if (timers.has(id)) {
    clearTimeout(timers.get(id));
    timers.delete(id);
  }
  save(reminders.filter(item => item.id !== id));
  return true;
}

module.exports = { parseDuration, addReminder, restoreReminders, listReminders, removeReminder };
