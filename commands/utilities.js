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

async function getJson(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'DIFASI-BOT/1.0' }
  });
  if (!response.ok) throw new Error('Service returned HTTP ' + response.status);
  return response.json();
}

const WEATHER_CODES = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
  55: 'Dense drizzle', 56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
  61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain', 66: 'Light freezing rain',
  67: 'Heavy freezing rain', 71: 'Slight snowfall', 73: 'Moderate snowfall',
  75: 'Heavy snowfall', 77: 'Snow grains', 80: 'Slight rain showers',
  81: 'Moderate rain showers', 82: 'Violent rain showers', 85: 'Slight snow showers',
  86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail'
};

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

  register(['weather'], 'Utilities', false, 'Show current weather for a city', async ctx => {
    const city = ctx.args.join(' ').trim();
    if (!city) return ctx.reply('Use: .weather Kampala');
    try {
      const geo = await getJson('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=' + encodeURIComponent(city));
      const place = geo.results && geo.results[0];
      if (!place) return ctx.reply('Could not find that place. Try: .weather Kampala');
      const weather = await getJson('https://api.open-meteo.com/v1/forecast?latitude=' + place.latitude + '&longitude=' + place.longitude + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto');
      const current = weather.current;
      const description = WEATHER_CODES[current.weather_code] || 'Unknown conditions';
      await ctx.reply([
        '*Weather — ' + place.name + '*' + (place.country ? ', ' + place.country : ''),
        'Condition: ' + description,
        'Temperature: ' + current.temperature_2m + '°C',
        'Feels like: ' + current.apparent_temperature + '°C',
        'Humidity: ' + current.relative_humidity_2m + '%',
        'Wind: ' + current.wind_speed_10m + ' km/h',
        'Timezone: ' + weather.timezone
      ].join('\n'));
    } catch (_) {
      await ctx.reply('Could not get weather information right now. Please try again later.');
    }
  });

  register(['translate'], 'Utilities', false, 'Translate text to another language', async ctx => {
    const target = (ctx.args[0] || '').toLowerCase();
    const text = ctx.args.slice(1).join(' ').trim();
    if (!target || !text) return ctx.reply('Use: .translate sw Hello, how are you?');
    try {
      const response = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(target) + '&dt=t&q=' + encodeURIComponent(text));
      if (!response.ok) throw new Error('Translation service returned HTTP ' + response.status);
      const data = await response.json();
      const translated = (data[0] || []).map(item => item && item[0]).filter(Boolean).join('');
      if (!translated) throw new Error('No translation returned');
      await ctx.reply('*Translation (' + target + '):*\n' + translated);
    } catch (_) {
      await ctx.reply('Could not translate that text. Please try again later.');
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
