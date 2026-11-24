const fs = require('fs');
const path = require('path');

const file = path.join(process.cwd(), 'database', 'economy.json');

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

function user(id) {
  const data = load();
  data[id] ||= { balance: 0, lastDaily: 0, lastWork: 0 };
  return data[id];
}

function balance(id) {
  return user(id).balance;
}

function change(id, amount) {
  const data = load();
  data[id] ||= { balance: 0, lastDaily: 0, lastWork: 0 };
  data[id].balance = Math.max(0, data[id].balance + amount);
  save(data);
  return data[id].balance;
}

function claimDaily(id) {
  const account = user(id);
  const now = Date.now();
  if (now - account.lastDaily < 86400000) {
    const left = 86400000 - (now - account.lastDaily);
    return { ok: false, wait: Math.ceil(left / 3600000) };
  }
  const reward = 100;
  account.lastDaily = now;
  change(id, reward);
  return { ok: true, reward };
}

function work(id) {
  const account = user(id);
  const now = Date.now();
  if (now - account.lastWork < 1800000) {
    const left = 1800000 - (now - account.lastWork);
    return { ok: false, wait: Math.ceil(left / 60000) };
  }
  const reward = 10 + Math.floor(Math.random() * 41);
  account.lastWork = now;
  change(id, reward);
  return { ok: true, reward };
}

function leaderboard() {
  const data = load();
  return Object.entries(data)
    .map(([id, account]) => ({ id, balance: account.balance || 0 }))
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 10);
}

module.exports = { balance, change, claimDaily, work, leaderboard };
