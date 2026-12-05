const pino = require('pino');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const config = require('../src/config');
const settings = require('../lib/settings');
const swarm = require('../lib/swarm');

function integer(value, min, max, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw new Error(label + ' must be a whole number from ' + min + ' to ' + max + '.');
  return number;
}

function collectionName(value) {
  const name = String(value || '').toLowerCase();
  if (!/^[a-z0-9_-]{1,24}$/.test(name)) throw new Error('Use a collection name of 1-24 letters, numbers, - or _.');
  return name;
}

function eventKey(value) {
  const key = String(value || '').toLowerCase().replace(/^[^a-z0-9_]+/, '');
  if (!/^[a-z0-9_]{1,20}$/.test(key)) throw new Error('Use a command name such as ping, menu, alive, welcome or goodbye.');
  return key;
}

function quotedSticker(ctx) {
  const info = ctx.message.message && ctx.message.message.extendedTextMessage && ctx.message.message.extendedTextMessage.contextInfo;
  if (!info || !info.quotedMessage || !info.quotedMessage.stickerMessage) return null;
  return { key: { remoteJid: ctx.chat, id: info.stanzaId, participant: info.participant, fromMe: false }, message: info.quotedMessage };
}

function statusText(p) {
  const cfg = swarm.get();
  const keys = Object.entries(cfg.commands).map(([key, value]) => key + ' -> ' + value.collection);
  const collections = swarm.listCollections().map(item => item.name + ' (' + item.total + ', ' + item.animated + ' animated)');
  return [
    '*Sticker Swarm*',
    'Status: ' + (cfg.enabled ? 'on' : 'off'),
    'Style: ' + (cfg.style === 'card' ? 'composite card' : 'separate stickers'),
    'Max stickers: ' + cfg.maxStickers,
    'Selection: ' + cfg.selection,
    'Source: ' + cfg.source,
    'Delay (separate style): ' + cfg.delayMs + ' ms',
    'Default collection: ' + cfg.defaultCollection,
    'Enabled for: ' + (keys.join(', ') || 'nothing yet'),
    'Collections: ' + (collections.join(', ') || 'none yet'),
    '',
    'Help: ' + p + 'swarm help'
  ].join('\n');
}

function helpText(p) {
  return [
    '*Sticker Swarm commands* (Master Owner only)',
    p + 'swarm on | off',
    p + 'swarm style card | separate',
    p + 'swarm max <1-16>',
    p + 'swarm select random | fixed',
    p + 'swarm source static | animated | both',
    p + 'swarm delay <300-5000>',
    p + 'swarm use <command> [collection]  (example: ping, menu, alive, welcome)',
    p + 'swarm unuse <command>',
    p + 'swarm add <collection>  (reply to a sticker)',
    p + 'swarm list [collection]',
    p + 'swarm remove <collection> <number>',
    p + 'swarm test [text]',
    p + 'swarm status'
  ].join('\n');
}

module.exports = function registerSwarmCommands(register) {
  register(['swarm', 'stickerswarm'], 'Administration', true, 'Manage the Sticker Swarm effect', async ctx => {
    const p = settings.get().prefix;
    const sub = (ctx.args[0] || 'status').toLowerCase();
    const a = ctx.args.slice(1).map(item => item.toLowerCase());
    const plain = text => ctx.reply(text, { plain: true });

    if (sub === 'status') return plain(statusText(p));
    if (sub === 'help') return plain(helpText(p));
    if (sub === 'on' || sub === 'off') {
      swarm.update({ enabled: sub === 'on' });
      return plain('Sticker Swarm is now ' + sub + '.');
    }
    if (sub === 'style') {
      const value = (a[0] || '').toLowerCase();
      if (!['card', 'separate'].includes(value)) throw new Error('Use ' + p + 'swarm style card or separate.');
      swarm.update({ style: value });
      return plain('Style saved: ' + value + (value === 'separate' ? '. Groups are limited to 5 stickers per response.' : '. Animated stickers appear as still frames inside the card.'));
    }
    if (sub === 'max') {
      const value = integer(a[0], 1, swarm.LIMITS.maxStickers, 'Max stickers');
      swarm.update({ maxStickers: value });
      return plain('Maximum stickers per response: ' + value);
    }
    if (sub === 'select') {
      const value = (a[0] || '').toLowerCase();
      if (!['random', 'fixed'].includes(value)) throw new Error('Use ' + p + 'swarm select random or fixed.');
      swarm.update({ selection: value });
      return plain('Selection saved: ' + value);
    }
    if (sub === 'source') {
      const value = (a[0] || '').toLowerCase();
      if (!['static', 'animated', 'both'].includes(value)) throw new Error('Use ' + p + 'swarm source static, animated or both.');
      swarm.update({ source: value });
      return plain('Sticker source saved: ' + value);
    }
    if (sub === 'delay') {
      const value = integer(a[0], 300, 5000, 'Delay');
      swarm.update({ delayMs: value });
      return plain('Delay saved: ' + value + ' ms');
    }
    if (sub === 'use') {
      const key = eventKey(a[0]);
      if (key === 'swarm' || key === 'stickerswarm') throw new Error('The swarm command cannot decorate itself.');
      const collection = a[1] ? collectionName(a[1]) : swarm.get().defaultCollection;
      const commands = { ...swarm.get().commands, [key]: { collection } };
      swarm.update({ commands });
      return plain('Sticker Swarm enabled for ' + key + ' using collection ' + collection + '.');
    }
    if (sub === 'unuse') {
      const key = eventKey(a[0]);
      const commands = { ...swarm.get().commands };
      delete commands[key];
      swarm.update({ commands });
      return plain('Sticker Swarm disabled for ' + key + '.');
    }
    if (sub === 'add') {
      const collection = collectionName(a[0] || swarm.get().defaultCollection);
      const quoted = quotedSticker(ctx);
      if (!quoted) throw new Error('Reply to a sticker with ' + p + 'swarm add ' + collection + '.');
      const buffer = await downloadMediaMessage(quoted, 'buffer', {}, { logger: pino({ level: 'silent' }), reuploadRequest: ctx.sock.updateMediaMessage });
      const result = swarm.addSticker(collection, buffer);
      const total = swarm.listStickers(collection).length;
      return plain((result.added ? 'Added' : 'Already in the collection') + ' (' + (result.animated ? 'animated' : 'static') + '). ' + collection + ' now has ' + total + ' stickers.');
    }
    if (sub === 'list') {
      if (!a[0]) {
        const collections = swarm.listCollections();
        return plain(collections.length ? collections.map(item => item.name + ': ' + item.total + ' stickers, ' + item.animated + ' animated').join('\n') : 'No collections yet. Reply to a sticker with ' + p + 'swarm add default.');
      }
      const collection = collectionName(a[0]);
      const items = swarm.listStickers(collection);
      return plain(items.length ? items.map((item, index) => (index + 1) + '. ' + (item.animated ? 'animated' : 'static') + (item.readonly ? ' (repo)' : '')).join('\n') : 'That collection is empty.');
    }
    if (sub === 'remove') {
      const collection = collectionName(a[0]);
      const index = integer(a[1], 1, 999, 'Sticker number');
      swarm.removeSticker(collection, index);
      return plain('Removed sticker ' + index + ' from ' + collection + '.');
    }
    if (sub === 'test') {
      const text = ctx.args.length > 1 ? ctx.args.slice(1).join(' ') : 'Sticker Swarm test. If you can read this, the card works.';
      const sent = await swarm.send(ctx.sock, ctx.chat, text, { key: 'test', force: true, quoted: ctx.message, title: config.botName + ' - TEST', subtitle: 'Sticker Swarm' });
      if (!sent) return plain('Swarm test did not send. ' + (swarm.note() || 'Check ' + p + 'swarm status.'));
      return;
    }
    return plain(helpText(p));
  });
};
