const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const config = require('../src/config');

const RUNTIME_DIR = path.resolve(process.env.SWARM_DIR || 'database/swarm');
const SEED_DIR = path.resolve(process.env.SWARM_SEED_DIR || 'assets/swarm');
const CONFIG_FILE = path.join(RUNTIME_DIR, 'config.json');
const LIMITS = { maxFileBytes: 1024 * 1024, maxPerCollection: 60, maxCollections: 20, maxStickers: 16, tileCache: 48 };
const NAME = /^[a-z0-9_-]{1,24}$/;
const KEY = /^[a-z0-9_]{1,20}$/;
const DEFAULTS = { enabled: false, style: 'card', maxStickers: 10, selection: 'random', source: 'both', delayMs: 1200, defaultCollection: 'default', commands: {} };

let sharpLib = null;
function sharp() {
  if (!sharpLib) sharpLib = require('sharp');
  return sharpLib;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sanitize(raw) {
  const out = JSON.parse(JSON.stringify(DEFAULTS));
  if (!raw || typeof raw !== 'object') return out;
  if (typeof raw.enabled === 'boolean') out.enabled = raw.enabled;
  if (['card', 'separate'].includes(raw.style)) out.style = raw.style;
  if (Number.isInteger(raw.maxStickers)) out.maxStickers = clamp(raw.maxStickers, 1, LIMITS.maxStickers);
  if (['random', 'fixed'].includes(raw.selection)) out.selection = raw.selection;
  if (['static', 'animated', 'both'].includes(raw.source)) out.source = raw.source;
  if (Number.isInteger(raw.delayMs)) out.delayMs = clamp(raw.delayMs, 300, 5000);
  if (typeof raw.defaultCollection === 'string' && NAME.test(raw.defaultCollection)) out.defaultCollection = raw.defaultCollection;
  if (raw.commands && typeof raw.commands === 'object') {
    for (const [key, value] of Object.entries(raw.commands)) {
      if (!KEY.test(key)) continue;
      const collection = value && typeof value.collection === 'string' && NAME.test(value.collection) ? value.collection : out.defaultCollection;
      out.commands[key] = { collection };
    }
  }
  return out;
}

let state = sanitize(null);
try {
  if (fs.existsSync(CONFIG_FILE)) state = sanitize(JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')));
} catch (error) {
  console.error('DIFASI swarm config ignored:', error.name);
}

function get() {
  return JSON.parse(JSON.stringify(state));
}

function update(patch) {
  const next = sanitize({ ...state, ...patch });
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  const temp = CONFIG_FILE + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(temp, CONFIG_FILE);
  state = next;
  return get();
}

function enabledFor(key) {
  return Boolean(state.enabled && key && state.commands[key]);
}

function isWebp(buffer) {
  return Buffer.isBuffer(buffer) && buffer.length > 30 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
}

function isAnimatedWebp(buffer) {
  return buffer.length > 21 && buffer.toString('ascii', 12, 16) === 'VP8X' && (buffer[20] & 0x02) === 0x02;
}

const animatedCache = new Map();
function animatedFile(file, mtimeMs) {
  const key = file + ':' + mtimeMs;
  if (animatedCache.has(key)) return animatedCache.get(key);
  let result = false;
  try {
    const fd = fs.openSync(file, 'r');
    const head = Buffer.alloc(32);
    fs.readSync(fd, head, 0, 32, 0);
    fs.closeSync(fd);
    result = isAnimatedWebp(head);
  } catch (_) {}
  if (animatedCache.size > 500) animatedCache.clear();
  animatedCache.set(key, result);
  return result;
}

function readCollection(dir, readonly) {
  try {
    return fs.readdirSync(dir).filter(name => name.toLowerCase().endsWith('.webp')).sort().map(name => {
      const file = path.join(dir, name);
      const stat = fs.statSync(file);
      return { file, name, readonly, animated: animatedFile(file, stat.mtimeMs) };
    });
  } catch (_) {
    return [];
  }
}

function listStickers(collection) {
  if (!NAME.test(collection)) return [];
  return [...readCollection(path.join(RUNTIME_DIR, 'stickers', collection), false), ...readCollection(path.join(SEED_DIR, collection), true)];
}

function listCollections() {
  const names = new Set();
  for (const root of [path.join(RUNTIME_DIR, 'stickers'), SEED_DIR]) {
    try {
      for (const entry of fs.readdirSync(root, { withFileTypes: true })) if (entry.isDirectory() && NAME.test(entry.name)) names.add(entry.name);
    } catch (_) {}
  }
  return [...names].sort().map(name => {
    const items = listStickers(name);
    return { name, total: items.length, animated: items.filter(item => item.animated).length };
  });
}

function addSticker(collection, buffer) {
  if (!NAME.test(collection)) throw new Error('Collection names use 1-24 letters, numbers, - or _.');
  if (!isWebp(buffer)) throw new Error('That file is not a WebP sticker.');
  if (buffer.length > LIMITS.maxFileBytes) throw new Error('Sticker is larger than 1 MB.');
  const existing = listCollections();
  if (!existing.some(item => item.name === collection) && existing.length >= LIMITS.maxCollections) throw new Error('Collection limit reached (' + LIMITS.maxCollections + ').');
  if (listStickers(collection).length >= LIMITS.maxPerCollection) throw new Error('This collection already has ' + LIMITS.maxPerCollection + ' stickers.');
  const name = crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 12) + '.webp';
  const dir = path.join(RUNTIME_DIR, 'stickers', collection);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, name);
  if (fs.existsSync(target)) return { added: false, animated: isAnimatedWebp(buffer) };
  fs.writeFileSync(target, buffer, { mode: 0o600 });
  return { added: true, animated: isAnimatedWebp(buffer) };
}

function removeSticker(collection, index) {
  const items = listStickers(collection);
  const item = items[index - 1];
  if (!item) throw new Error('No sticker with that number.');
  if (item.readonly) throw new Error('That sticker ships with the repository. Remove it from assets/swarm in Git.');
  fs.unlinkSync(item.file);
  return item.name;
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function pick(collection, cfg) {
  const list = listStickers(collection).filter(item => cfg.source === 'both' || (cfg.source === 'animated') === item.animated);
  if (cfg.selection === 'random') shuffle(list);
  return list.slice(0, cfg.maxStickers);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distribute(n) {
  if (n <= 2) return { top: n, bottom: 0, left: 0, right: 0 };
  const top = Math.max(1, Math.round(n * 0.3));
  const bottom = Math.max(1, Math.round(n * 0.3));
  const rest = n - top - bottom;
  const left = Math.ceil(rest / 2);
  return { top, bottom, left, right: rest - left };
}

function layout(W, H, border, count, rand) {
  const slots = [];
  if (count < 1) return slots;
  const MIN = 64;
  let { top, bottom, left, right } = distribute(count);
  const sideSpan = H - 2 * border;
  const sideCap = Math.max(0, Math.floor(sideSpan / (MIN * 1.1)));
  let overflow = Math.max(0, left - sideCap) + Math.max(0, right - sideCap);
  left = Math.min(left, sideCap);
  right = Math.min(right, sideCap);
  const rowCap = Math.floor(W / (MIN * 1.15));
  while (overflow > 0 && (top < rowCap || bottom < rowCap)) {
    if (top <= bottom && top < rowCap) top++;
    else if (bottom < rowCap) bottom++;
    else top++;
    overflow--;
  }
  const base = Math.min(border * 0.7, 136);
  const place = (cx, cy, spacing) => {
    const wanted = base * (0.86 + rand() * 0.28);
    const size = Math.round(Math.max(MIN, Math.min(wanted, spacing * 1.08)) / 16) * 16;
    slots.push({ cx, cy, size, angle: Math.round((rand() - 0.5) * 28) });
  };
  const row = (n, cy) => {
    for (let i = 0; i < n; i++) {
      const spacing = W / n;
      place(spacing * (i + 0.5) + (rand() - 0.5) * spacing * 0.14, cy + (rand() - 0.5) * border * 0.16, spacing);
    }
  };
  const column = (n, cx) => {
    for (let i = 0; i < n; i++) {
      const spacing = sideSpan / n;
      place(cx + (rand() - 0.5) * border * 0.16, border + spacing * (i + 0.5) + (rand() - 0.5) * spacing * 0.14, spacing);
    }
  };
  row(top, border / 2);
  row(bottom, H - border / 2);
  column(left, border / 2);
  column(right, W - border / 2);
  return slots;
}

function wrap(text, max) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    let line = '';
    for (let word of raw.split(/\s+/).filter(Boolean)) {
      while (word.length > max) {
        if (line) { out.push(line); line = ''; }
        out.push(word.slice(0, max));
        word = word.slice(max);
      }
      if (!line) line = word;
      else if ((line + ' ' + word).length <= max) line += ' ' + word;
      else { out.push(line); line = word; }
    }
    out.push(line);
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return out;
}

const EMOJI = /[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D]/gu;

function cleanForCard(text) {
  const raw = String(text);
  const cleaned = raw.replace(/[*`]/g, '').replace(EMOJI, '').trim();
  return { cleaned, lossless: cleaned === raw.replace(/[*`]/g, '').trim() };
}

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const tiles = new Map();
async function tile(file, size) {
  const stat = fs.statSync(file);
  const key = file + ':' + stat.mtimeMs + ':' + size;
  if (tiles.has(key)) {
    const hit = tiles.get(key);
    tiles.delete(key);
    tiles.set(key, hit);
    return hit;
  }
  const buffer = await sharp()(file, { animated: false, pages: 1 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  tiles.set(key, buffer);
  if (tiles.size > LIMITS.tileCache) tiles.delete(tiles.keys().next().value);
  return buffer;
}

const CARD = { width: 1000, border: 170, pad: 44, lineHeight: 50, titleHeight: 74, maxLines: 14, maxChars: 30 };

async function renderCard(lines, title, picks, rand) {
  const { width: W, border, pad, lineHeight, titleHeight } = CARD;
  const panelHeight = Math.max(240, titleHeight + lines.length * lineHeight + pad * 2);
  const H = panelHeight + border * 2;
  const dots = Array.from({ length: 18 }, () => '<circle cx="' + Math.round(rand() * W) + '" cy="' + Math.round(rand() * H) + '" r="' + (2 + Math.round(rand() * 4)) + '" fill="#ffffff" opacity="' + (0.12 + rand() * 0.2).toFixed(2) + '"/>').join('');
  const textLines = lines.map((line, i) => '<text x="' + W / 2 + '" y="' + (border + pad + titleHeight + 34 + i * lineHeight) + '" font-size="36" text-anchor="middle" fill="#101828">' + esc(line) + '</text>').join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" font-family="DejaVu Sans, Arial, Helvetica, sans-serif">'
    + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1b3a"/><stop offset="1" stop-color="#2556b8"/></linearGradient></defs>'
    + '<rect width="' + W + '" height="' + H + '" fill="url(#g)"/>' + dots
    + '<rect x="' + (border - 10) + '" y="' + (border - 10) + '" width="' + (W - 2 * border + 20) + '" height="' + (panelHeight + 20) + '" rx="40" fill="#ffffff" opacity="0.18"/>'
    + '<rect x="' + border + '" y="' + border + '" width="' + (W - 2 * border) + '" height="' + panelHeight + '" rx="34" fill="#ffffff" opacity="0.96" stroke="#7fb2ff" stroke-width="4"/>'
    + '<text x="' + W / 2 + '" y="' + (border + pad + 30) + '" font-size="34" font-weight="bold" text-anchor="middle" fill="#1d3f8f">' + esc(title) + '</text>'
    + '<rect x="' + (W / 2 - 90) + '" y="' + (border + pad + 46) + '" width="180" height="4" rx="2" fill="#7fb2ff"/>'
    + textLines + '</svg>';
  const slots = layout(W, H, border, picks.length, rand);
  const layers = [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    try {
      const input = await tile(picks[i].file, slot.size);
      const rotated = await sharp()(input).rotate(slot.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer({ resolveWithObject: true });
      const left = clamp(Math.round(slot.cx - rotated.info.width / 2), 0, W - rotated.info.width);
      const top = clamp(Math.round(slot.cy - rotated.info.height / 2), 0, H - rotated.info.height);
      layers.push({ input: rotated.data, left, top });
    } catch (error) {
      console.error('DIFASI swarm sticker skipped:', error.name);
    }
  }
  if (!layers.length) return null;
  return sharp()(Buffer.from(svg)).composite(layers).jpeg({ quality: 88 }).toBuffer();
}

const lastSent = new Map();
const busy = new Set();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let lastNote = '';

async function sendCard(sock, chat, text, picks, opts) {
  const title = opts.title || config.botName;
  const prepared = cleanForCard(text);
  const lines = wrap(prepared.cleaned, CARD.maxChars);
  const mentions = opts.mentions && opts.mentions.length ? opts.mentions : null;
  const inline = prepared.lossless && !mentions && lines.length > 0 && lines.length <= CARD.maxLines;
  const cardLines = inline ? lines : wrap(opts.subtitle || '', CARD.maxChars);
  const image = await renderCard(cardLines, title, picks, mulberry32(crypto.randomInt(1, 2 ** 31)));
  if (!image) return null;
  const quoted = opts.quoted ? { quoted: opts.quoted } : undefined;
  if (inline) return sock.sendMessage(chat, { image }, quoted);
  if (text.length <= 1000) return sock.sendMessage(chat, { image, caption: text, mentions: mentions || undefined }, quoted);
  const sent = await sock.sendMessage(chat, { image }, quoted);
  try {
    await sock.sendMessage(chat, { text, mentions: mentions || undefined }, quoted);
  } catch (error) {
    console.error('DIFASI swarm follow-up failed:', error.code || error.name);
  }
  return sent;
}

async function sendSeparate(sock, chat, text, picks, opts, cfg) {
  const quoted = opts.quoted ? { quoted: opts.quoted } : undefined;
  const group = chat.endsWith('@g.us');
  const sent = await sock.sendMessage(chat, { text, mentions: opts.mentions && opts.mentions.length ? opts.mentions : undefined }, quoted);
  const limit = group ? Math.min(picks.length, 5) : picks.length;
  const delay = Math.max(group ? 1000 : 500, cfg.delayMs);
  for (let i = 0; i < limit; i++) {
    await sleep(delay);
    try {
      await sock.sendMessage(chat, { sticker: await fs.promises.readFile(picks[i].file) });
    } catch (error) {
      console.error('DIFASI swarm sticker failed:', error.code || error.name);
    }
  }
  return sent;
}

async function send(sock, chat, text, opts = {}) {
  const cfg = state;
  const key = opts.key;
  if (!opts.force && !enabledFor(key)) return null;
  if (!chat || busy.has(chat)) return null;
  const group = chat.endsWith('@g.us');
  const cooldown = opts.force ? 0 : group ? 15000 : 4000;
  if (Date.now() - (lastSent.get(chat) || 0) < cooldown) return null;
  const collection = (cfg.commands[key] && cfg.commands[key].collection) || opts.collection || cfg.defaultCollection;
  busy.add(chat);
  try {
    const picks = pick(collection, cfg);
    if (!picks.length) {
      lastNote = 'No usable stickers in collection "' + collection + '".';
      return null;
    }
    const result = cfg.style === 'separate'
      ? await sendSeparate(sock, chat, text, picks, opts, cfg)
      : await sendCard(sock, chat, text, picks, opts);
    if (result) lastSent.set(chat, Date.now());
    if (lastSent.size > 500) lastSent.clear();
    lastNote = result ? '' : 'The card could not be rendered.';
    return result || null;
  } catch (error) {
    lastNote = 'Swarm failed: ' + (error.code || error.name);
    console.error('DIFASI swarm failed:', error.code || error.name);
    return null;
  } finally {
    busy.delete(chat);
  }
}

function note() {
  return lastNote;
}

module.exports = { LIMITS, get, update, enabledFor, send, note, listStickers, listCollections, addSticker, removeSticker, isWebp, isAnimatedWebp, layout, wrap, cleanForCard, sanitize, distribute, mulberry32 };
