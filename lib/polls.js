const fs = require('node:fs');
const path = require('node:path');
const config = require('../src/config');

const FILE = path.resolve(process.env.POLLS_FILE || 'database/polls.json');
const LIMITS = { question: 200, option: 60, description: 400, closing: 300, minMs: 5 * 60000, maxMs: 24 * 3600000, audience: 1000, seen: 2000, polls: 200 };
const LETTERS = ['A', 'B', 'C', 'D'];
const KEYCAPS = LETTERS.map(letter => letter + '\uFE0F\u20E3');
const STATUS_JID = 'status@broadcast';

let data = { nextId: 1, polls: {}, seen: [] };
try {
  if (fs.existsSync(FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8'));
      if (!parsed || typeof parsed !== 'object' || typeof parsed.polls !== 'object' || Array.isArray(parsed.polls)) throw new Error('shape');
      data = { nextId: 1, polls: parsed.polls, seen: Array.isArray(parsed.seen) ? parsed.seen.filter(item => typeof item === 'string').slice(-LIMITS.seen) : [] };
      const highest = Object.keys(data.polls).map(Number).filter(Number.isInteger).reduce((a, b) => Math.max(a, b), 0);
      data.nextId = Math.max(highest + 1, Number.isInteger(parsed.nextId) ? parsed.nextId : 1);
    } catch (error) {
      fs.copyFileSync(FILE, FILE + '.corrupt-' + Date.now());
      console.error('DIFASI polls file was unreadable; a backup copy was kept.');
    }
  }
} catch (_) {}

const seen = new Set(data.seen);
const byStatusId = new Map();
function reindex() {
  byStatusId.clear();
  for (const poll of Object.values(data.polls)) if (poll.statusMessageId) byStatusId.set(poll.statusMessageId, poll.id);
}
reindex();

function save() {
  data.seen = [...seen].slice(-LIMITS.seen);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const temp = FILE + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(temp, FILE);
}

function voterKey(jid) {
  const value = String(jid || '');
  if (!value) return '';
  const [user, domain] = value.split('@');
  return user.split(':')[0] + '@' + (domain || 's.whatsapp.net');
}

function noteContact(jid, isGroup) {
  const key = voterKey(jid);
  if (isGroup || !key.endsWith('@s.whatsapp.net') || seen.has(key)) return;
  seen.add(key);
  if (seen.size > LIMITS.seen) seen.delete(seen.values().next().value);
}

function parseDuration(value) {
  const match = String(value || '').trim().toLowerCase().match(/^(\d{1,4})\s*(m|h)$/);
  if (!match) return null;
  const ms = Number(match[1]) * (match[2] === 'm' ? 60000 : 3600000);
  return ms >= LIMITS.minMs && ms <= LIMITS.maxMs ? ms : null;
}

function parseCreate(raw) {
  const parts = String(raw || '').split('|').map(item => item.trim()).filter(Boolean);
  const fields = { description: '', closing: '', time: '', audience: 'seen', confirm: 'on' };
  const plain = [];
  for (const part of parts) {
    const match = part.match(/^(desc|description|time|duration|close|closing|audience|confirm)\s*:\s*(.*)$/i);
    if (!match) { plain.push(part); continue; }
    const name = match[1].toLowerCase();
    const value = match[2].trim();
    if (name === 'desc' || name === 'description') fields.description = value;
    else if (name === 'time' || name === 'duration') fields.time = value;
    else if (name === 'close' || name === 'closing') fields.closing = value;
    else fields[name] = value.toLowerCase();
  }
  const [question, ...options] = plain;
  if (!question) throw new Error('Add a question.');
  if (options.length < 2 || options.length > 4) throw new Error('Provide 2 to 4 options.');
  if (question.length > LIMITS.question) throw new Error('Question is too long (max ' + LIMITS.question + ').');
  if (options.some(item => item.length > LIMITS.option)) throw new Error('Each option must be ' + LIMITS.option + ' characters or fewer.');
  if (new Set(options.map(item => item.toLowerCase())).size !== options.length) throw new Error('Options must be different.');
  if (fields.description.length > LIMITS.description) throw new Error('Description is too long (max ' + LIMITS.description + ').');
  if (fields.closing.length > LIMITS.closing) throw new Error('Closing message is too long (max ' + LIMITS.closing + ').');
  const durationMs = fields.time ? parseDuration(fields.time) : LIMITS.maxMs;
  if (!durationMs) throw new Error('Use a duration from 5m to 24h, for example time: 6h. Status updates disappear after 24 hours.');
  if (!['seen', 'groups'].includes(fields.audience)) throw new Error('audience must be seen or groups.');
  return { question, options, description: fields.description, closing: fields.closing, durationMs, audience: fields.audience, confirm: fields.confirm !== 'off' };
}

function list(letters) {
  const used = letters.map(item => item);
  return used.length < 2 ? used.join('') : used.slice(0, -1).join(', ') + ' or ' + used[used.length - 1];
}

function statusText(poll) {
  const lines = ['📊 *' + poll.question + '*', ''];
  if (poll.description) lines.push(poll.description, '');
  poll.options.forEach((option, index) => lines.push(KEYCAPS[index] + ' ' + option.label));
  lines.push('', 'Reply to this status with ' + list(poll.options.map(option => option.key)) + ' to vote.');
  lines.push('⏳ ' + durationText(poll.closesAt - poll.createdAt) + ' to vote.');
  return lines.join('\n');
}

function durationText(ms) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return minutes + 'm';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours + 'h' + (rest ? ' ' + rest + 'm' : '');
}

function isClosed(poll, now = Date.now()) {
  return poll.status === 'closed' || now >= poll.closesAt;
}

function counts(poll) {
  const result = Object.fromEntries(poll.options.map(option => [option.key, 0]));
  for (const vote of Object.values(poll.votes)) if (result[vote.option] !== undefined) result[vote.option]++;
  return result;
}

function percentages(values, total) {
  if (!total) return values.map(() => 0);
  const raw = values.map(value => value / total * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((value, index) => ({ index, rest: value - floors[index] })).sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (let i = 0; left > 0 && i < order.length; i++, left--) floors[order[i].index]++;
  return floors;
}

function results(poll) {
  const tally = counts(poll);
  const values = poll.options.map(option => tally[option.key]);
  const total = values.reduce((a, b) => a + b, 0);
  const percent = percentages(values, total);
  const lines = ['📊 *POLL RESULTS*', '*#' + poll.id + ' — ' + poll.question + '*', ''];
  poll.options.forEach((option, index) => lines.push(KEYCAPS[index] + ' ' + option.label + ': ' + values[index] + (values[index] === 1 ? ' vote' : ' votes') + ' (' + percent[index] + '%)'));
  lines.push('', 'Total votes: ' + total);
  const top = Math.max(...values);
  const winners = poll.options.filter((option, index) => values[index] === top);
  if (!total) lines.push('Winner: no votes yet');
  else if (winners.length === 1) lines.push('Winner: ' + winners[0].label);
  else lines.push('Winner: tie between ' + winners.map(option => option.label).join(' and '));
  if (isClosed(poll)) lines.push('Status: closed (' + (poll.closeReason === 'ended' ? 'ended by owner' : 'time expired') + ')');
  else lines.push('Status: active, closes in ' + durationText(poll.closesAt - Date.now()));
  return lines.join('\n');
}

function normalizeLabel(value) {
  return String(value).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function parseChoice(text, poll) {
  const clean = String(text || '').replace(/[\uFE0F\u20E3\u200D]/g, '').trim();
  if (!clean || clean.length > 60) return null;
  const letter = clean.match(/^(?:(?:option|vote|choice)\s+)?([A-Da-d1-4])[\s.)!:,-]*$/i);
  if (letter) {
    const token = letter[1].toUpperCase();
    const index = /\d/.test(token) ? Number(token) - 1 : LETTERS.indexOf(token);
    return poll.options[index] ? poll.options[index].key : null;
  }
  const wanted = normalizeLabel(clean);
  if (wanted.length < 2) return null;
  const hit = poll.options.find(option => normalizeLabel(option.label) === wanted);
  return hit ? hit.key : null;
}

function unwrap(message) {
  let current = message;
  for (let i = 0; i < 3 && current; i++) {
    if (current.ephemeralMessage) current = current.ephemeralMessage.message;
    else if (current.viewOnceMessage) current = current.viewOnceMessage.message;
    else break;
  }
  return current || {};
}

function textOf(message) {
  const content = unwrap(message.message);
  return content.conversation || (content.extendedTextMessage && content.extendedTextMessage.text) || '';
}

function contextOf(message) {
  for (const value of Object.values(unwrap(message.message))) if (value && typeof value === 'object' && value.contextInfo) return value.contextInfo;
  return null;
}

let currentSock = null;
let timer = null;
function attach(sock) {
  currentSock = sock;
  if (!timer) {
    timer = setInterval(() => { sweep().catch(() => {}); }, 60000);
    if (timer.unref) timer.unref();
  }
}

function ownerJid() {
  const digits = String(config.ownerNumber || '').replace(/\D/g, '');
  if (digits) return digits + '@s.whatsapp.net';
  return currentSock && currentSock.user ? voterKey(currentSock.user.id) : '';
}

function selfJid(sock) {
  return sock.user && sock.user.id ? voterKey(sock.user.id) : '';
}

async function buildAudience(sock, mode) {
  const set = new Set(seen);
  if (mode === 'groups') {
    const groups = await sock.groupFetchAllParticipating();
    for (const group of Object.values(groups || {})) {
      for (const participant of group.participants || []) {
        const key = voterKey(participant.id);
        if (key.endsWith('@s.whatsapp.net')) set.add(key);
      }
    }
  }
  const own = selfJid(sock);
  set.delete(own);
  const others = [...set].slice(0, LIMITS.audience - 1);
  return own ? [own, ...others] : others;
}

async function postStatus(sock, text, recipients) {
  return sock.sendMessage(STATUS_JID, { text }, { backgroundColor: '#0b1b3a', font: 2, statusJidList: recipients });
}

async function createPoll(sock, raw) {
  attach(sock);
  if (Object.keys(data.polls).length >= LIMITS.polls) throw new Error('Too many saved polls. Delete old ones with deletepoll first.');
  const input = parseCreate(raw);
  const recipients = await buildAudience(sock, input.audience);
  if (recipients.length < 2) throw new Error('No contacts known yet. Contacts must message the bot first, or add "| audience: groups" to use group members.');
  const now = Date.now();
  const poll = {
    id: String(data.nextId),
    question: input.question,
    description: input.description,
    options: input.options.map((label, index) => ({ key: LETTERS[index], label })),
    closingMessage: input.closing,
    confirm: input.confirm,
    createdAt: now,
    closesAt: now + input.durationMs,
    status: 'active',
    closeReason: '',
    statusMessageId: '',
    recipients,
    votes: {}
  };
  const sent = await postStatus(sock, statusText(poll), recipients);
  if (!sent || !sent.key || !sent.key.id) throw new Error('WhatsApp did not return a status message ID.');
  poll.statusMessageId = sent.key.id;
  data.nextId++;
  data.polls[poll.id] = poll;
  byStatusId.set(poll.statusMessageId, poll.id);
  save();
  return { poll, audience: recipients.length - 1 };
}

function get(id) {
  return data.polls[String(id)] || null;
}

function all() {
  return Object.values(data.polls).sort((a, b) => Number(a.id) - Number(b.id));
}

function active() {
  return all().filter(poll => !isClosed(poll));
}

async function closePoll(sock, poll, reason) {
  if (poll.status === 'closed') return false;
  poll.status = 'closed';
  poll.closeReason = reason;
  poll.closedAt = Date.now();
  save();
  const target = sock || currentSock;
  if (target && poll.closingMessage) {
    try {
      await postStatus(target, '📊 *POLL CLOSED*\n*' + poll.question + '*\n\n' + poll.closingMessage, poll.recipients || []);
    } catch (error) {
      console.error('DIFASI poll closing status failed:', error.code || error.name);
    }
  }
  return true;
}

async function sweep() {
  const now = Date.now();
  for (const poll of all()) {
    if (poll.status === 'active' && now >= poll.closesAt) {
      await closePoll(currentSock, poll, 'expired');
      const owner = ownerJid();
      if (currentSock && owner) {
        try { await currentSock.sendMessage(owner, { text: 'Poll #' + poll.id + ' has closed.\n\n' + results(poll) }); } catch (_) {}
      }
    }
  }
}

async function deletePoll(sock, poll) {
  let removedStatus = false;
  if (sock && poll.statusMessageId) {
    try {
      await sock.sendMessage(STATUS_JID, { delete: { remoteJid: STATUS_JID, fromMe: true, id: poll.statusMessageId } }, { statusJidList: poll.recipients || [] });
      removedStatus = true;
    } catch (_) {}
  }
  delete data.polls[poll.id];
  byStatusId.delete(poll.statusMessageId);
  save();
  return removedStatus;
}

async function handleVote(sock, message) {
  const info = contextOf(message);
  if (!info || !info.stanzaId || !byStatusId.has(info.stanzaId)) return false;
  const chat = message.key.remoteJid;
  if (!chat || chat.endsWith('@g.us') || chat === STATUS_JID) return true;
  try {
    attach(sock);
    const poll = get(byStatusId.get(info.stanzaId));
    if (!poll) return true;
    const voter = voterKey(message.key.participant || chat);
    if (!voter) return true;
    const reply = text => poll.confirm ? sock.sendMessage(chat, { text }, { quoted: message }).catch(() => {}) : null;
    if (isClosed(poll)) {
      if (poll.status === 'active') await closePoll(sock, poll, 'expired');
      await reply('Voting for this poll is closed.');
      return true;
    }
    const choice = parseChoice(textOf(message), poll);
    if (!choice) return true;
    const option = poll.options.find(item => item.key === choice);
    const previous = poll.votes[voter];
    if (previous && previous.option === choice) {
      await reply('You already voted ' + choice + ' — ' + option.label + '.');
      return true;
    }
    poll.votes[voter] = { option: choice, at: Date.now(), changes: previous ? (previous.changes || 0) + 1 : 0 };
    save();
    await reply(previous ? '✅ Vote changed to ' + choice + ' — ' + option.label + '.' : '✅ Vote recorded: ' + choice + ' — ' + option.label + '.');
  } catch (error) {
    console.error('DIFASI poll vote failed:', error.code || error.name);
  }
  return true;
}

module.exports = { LIMITS, attach, noteContact, createPoll, get, all, active, closePoll, deletePoll, results, isClosed, handleVote, parseChoice, parseCreate, parseDuration, percentages, statusText, counts, voterKey, durationText };
