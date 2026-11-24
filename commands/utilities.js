const QRCode = require('qrcode');
const reminders = require('../lib/reminders');

function safeCalculate(expression) {
  const cleaned = expression.replace(/\s+/g, '');
  if (!cleaned || cleaned.length > 100) throw new Error('Provide a shorter calculation.');
  if (!/^[0-9+\-*/%^().]+$/.test(cleaned)) throw new Error('Only numbers and + - * / % ^ ( ) are allowed.');
  const tokens = cleaned.match(/\d+(?:\.\d+)?|[-+*/%^()]/g);
  if (!tokens) throw new Error('Invalid calculation.');
  let index = 0;
  const peek = () => tokens[index];
  const next = () => tokens[index++];
  function expression() {
    let value = term();
    while (peek() === '+' || peek() === '-') {
      const operator = next();
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }
  function term() {
    let value = power();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const operator = next();
      const right = power();
      if (operator === '*') value *= right;
      else if (operator === '/') value /= right;
      else value %= right;
    }
    return value;
  }
  function power() {
    const base = factor();
    if (peek() === '^') {
      next();
      return Math.pow(base, power());
    }
    return base;
  }
  function factor() {
    const token = next();
    if (token === '(') {
      const value = expression();
      if (next() !== ')') throw new Error('Missing closing bracket.');
      return value;
    }
    if (token === '-') return -factor();
    if (token === '+') return factor();
    const number = Number(token);
    if (!Number.isFinite(number)) throw new Error('Invalid calculation.');
    return number;
  }
  const result = expression();
  if (index !== tokens.length || !Number.isFinite(result)) throw new Error('Invalid calculation.');
  return result;
}

module.exports = function registerUtilityCommands(register) {
  register(['calc'], 'Utilities', false, 'Calculate a mathematical expression', async ctx => {
    const expression = ctx.args.join(' ');
    if (!expression) return ctx.reply('Example: .calc 12 * (8 + 4)');
    try {
      await ctx.reply(expression + ' = ' + safeCalculate(expression));
    } catch (error) {
      await ctx.reply(error.message || 'Invalid calculation.');
    }
  });

  register(['qr'], 'Utilities', false, 'Create a QR code image', async ctx => {
    const text = ctx.args.join(' ');
    if (!text) return ctx.reply('Provide text or a link. Example: .qr https://example.com');
    const image = await QRCode.toBuffer(text, { width: 512 });
    await ctx.sock.sendMessage(ctx.chat, { image, caption: 'QR code for:\n' + text }, { quoted: ctx.message });
  });

  register(['shorturl'], 'Utilities', false, 'Shorten a link', async ctx => {
    const url = ctx.args[0];
    if (!url || !/^https?:\/\//i.test(url)) return ctx.reply('Provide a full link starting with http:// or https://.');
    try {
      const response = await fetch('https://is.gd/create.php?format=simple&url=' + encodeURIComponent(url));
      const shortUrl = (await response.text()).trim();
      if (!shortUrl.startsWith('http')) throw new Error('unavailable');
      await ctx.reply(shortUrl);
    } catch (_) {
      await ctx.reply('Could not shorten that link. Please try again later.');
    }
  });

  register(['time'], 'Utilities', false, 'Show the time in a timezone', async ctx => {
    const zone = ctx.args[0] || 'Africa/Kampala';
    try {
      const time = new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'full', timeStyle: 'long' }).format(new Date());
      await ctx.reply('*' + zone + '*\n' + time);
    } catch (_) {
      await ctx.reply('Provide a valid IANA timezone, for example: .time Africa/Kampala');
    }
  });

  register(['base64'], 'Utilities', false, 'Encode or decode Base64 text', async ctx => {
    const action = (ctx.args[0] || '').toLowerCase();
    const text = ctx.args.slice(1).join(' ');
    if (!['encode', 'decode'].includes(action) || !text) {
      return ctx.reply('Use: .base64 encode Hello\nOr: .base64 decode SGVsbG8=');
    }
    try {
      const result = action === 'encode'
        ? Buffer.from(text, 'utf8').toString('base64')
        : Buffer.from(text, 'base64').toString('utf8');
      await ctx.reply(result);
    } catch (_) {
      await ctx.reply('Could not ' + action + ' that text.');
    }
  });

  register(['remind'], 'Utilities', false, 'Set a personal reminder', async ctx => {
    const duration = reminders.parseDuration(ctx.args[0]);
    const text = ctx.args.slice(1).join(' ').trim();
    if (!duration || !text) return ctx.reply('Use: .remind 10m Drink water\nUnits: s, m, h, d');
    if (duration > 30 * 86400000) return ctx.reply('Reminders can be up to 30 days ahead.');
    reminders.addReminder(ctx.sock, ctx.chat, ctx.sender, duration, text);
    await ctx.reply('Reminder saved. I will remind you about: ' + text);
  });

  register(['reminders'], 'Utilities', false, 'List your reminders', async ctx => {
    const items = reminders.listReminders(ctx.sender);
    if (!items.length) return ctx.reply('You have no active reminders.');
    await ctx.reply(items.map(item => item.id + ' — ' + new Date(item.dueAt).toLocaleString() + '\n' + item.text).join('\n\n'));
  });

  register(['delreminder'], 'Utilities', false, 'Delete one of your reminders', async ctx => {
    const id = ctx.args[0];
    if (!id) return ctx.reply('Provide a reminder ID from .reminders.');
    await ctx.reply(reminders.removeReminder(id, ctx.sender) ? 'Reminder deleted.' : 'Reminder not found.');
  });
};
