const config = require('./config');
const settings = require('../lib/settings');
const groups = require('../lib/groups');
const status = require('../lib/status');
const moderation = require('../lib/moderation');
const chatbot = require('../lib/chatbot');
const ai = require('../lib/ai');
const decor = require('../lib/decor');
const swarm = require('../lib/swarm');
const polls = require('../lib/polls');
const { permissions, allowed } = require('../lib/permissions');
const commands = new Map();

function register(names, category, ownerOnly, description, run) {
  const entry = { names, category, ownerOnly, description, run };
  for (const name of names) {
    if (commands.has(name)) throw new Error('Duplicate command: ' + name);
    commands.set(name, entry);
  }
}

register(['menu', 'help'], 'General', false, 'Show command categories', async ctx => {
  const categories = {};
  for (const entry of new Set(commands.values())) {
    if (entry.ownerOnly && !ctx.owner) continue;
    (categories[entry.category] ||= []).push(settings.get().prefix + entry.names[0] + ' — ' + entry.description);
  }
  await ctx.reply([config.botName, ...Object.entries(categories).map(([name, lines]) => '\n*' + name + '*\n' + lines.join('\n')), '\n' + config.channelName, config.channelLink].join('\n'));
});

register(['ping'], 'General', false, 'Check response', ctx => ctx.reply('Pong!'));
register(['alive'], 'General', false, 'Check bot status', ctx => ctx.reply(config.botName + ' is running.'));
register(['owner'], 'General', false, 'Owner and channel', ctx => ctx.reply(config.ownerNumber + '\n' + config.channelLink));
register(['settings'], 'Administration', true, 'View current settings', ctx => ctx.reply(JSON.stringify(settings.get(), null, 2)));
register(['setprefix'], 'Administration', true, 'Set a persistent prefix', async ctx => {
  const prefix = ctx.args[0];
  if (ctx.args.length !== 1 || !prefix || prefix.length > 5 || /\s/.test(prefix)) return ctx.reply('Provide one prefix of 1–5 non-whitespace characters.');
  settings.update({ prefix });
  await ctx.reply('Prefix saved: ' + prefix);
});
async function changeMode(ctx, mode) {
  if (!['public', 'private', 'inbox', 'groups'].includes(mode)) return ctx.reply('Choose public, private, inbox, or groups.');
  settings.update({ mode });
  await ctx.reply('Mode saved: ' + mode);
}
register(['setmode'], 'Administration', true, 'Choose public/private/inbox/groups', ctx => changeMode(ctx, ctx.args[0]));
for (const mode of ['public', 'private', 'inbox', 'groups']) register([mode], 'Administration', true, 'Enable ' + mode + ' mode', ctx => changeMode(ctx, ctx.args[0]));
register(['sudolist'], 'Administration', true, 'List privileged numbers', ctx => ctx.reply(settings.get().sudo.join('\n') || 'No sudo users.'));
for (const action of ['addsudo', 'delsudo']) register([action], 'Administration', true, 'Manage privileged numbers', async ctx => {
  const raw = ctx.args[0] || '';
  const id = raw.replace(/^\+/, '');
  if (ctx.args.length !== 1 || !/^\d{7,15}$/.test(id)) return ctx.reply('Provide one international phone number, 7–15 digits.');
  const sudo = new Set(settings.get().sudo);
  if (action === 'addsudo') sudo.add(id); else sudo.delete(id);
  settings.update({ sudo: [...sudo] });
  await ctx.reply('Sudo list saved.');
});
register(['decor'], 'Administration', true, 'Toggle or test decorative quotes', async ctx => {
  const action = (ctx.args[0] || '').toLowerCase();
  if (!action || action === 'status') return ctx.reply('Decorative quotes are ' + (settings.get().decor ? 'on' : 'off') + '. Use ' + settings.get().prefix + 'decor on, ' + settings.get().prefix + 'decor off, or ' + settings.get().prefix + 'decor test.');
  if (action === 'on' || action === 'off') {
    settings.update({ decor: action === 'on' });
    return ctx.reply('Decorative quotes are now ' + (action === 'on' ? 'on' : 'off') + '.');
  }
  if (action === 'test') return ctx.reply(decor.quote('Decor Test', 'Hello 👋\nThis is a decorative quote test.\nhttps://example.com'));
  return ctx.reply('Use on, off, test, or status.');
});

require('../commands/group')(register);
require('../commands/status')(register);
require('../commands/utilities')(register);
require('../commands/games')(register);
require('../commands/moderation')(register);
require('../commands/ai')(register);
require('../commands/downloads')(register);
require('../commands/stickers')(register);
require('../commands/chatbot')(register);
require('../commands/profile')(register);
require('../commands/swarm')(register);
require('../commands/polls')(register);

async function handleCommand(sock, message, command, text, sender) {
  const chat = message.key.remoteJid;
  if (!chat || chat === 'status@broadcast' || chat.endsWith('@broadcast')) return;
  const isGroup = chat.endsWith('@g.us');
  polls.attach(sock);
  const access = permissions(sender);
  if (!allowed(settings.get().mode, isGroup, access.privileged)) return;
  const reply = async (value, options = {}) => {
    const raw = String(value);
    if (!options.plain && !raw.includes('@') && swarm.enabledFor(command)) {
      const sent = await swarm.send(sock, chat, raw, { key: command, quoted: message, title: config.botName + ' - ' + command.toUpperCase(), subtitle: 'Sticker Swarm' });
      if (sent) return sent;
    }
    const shouldDecorate = !options.plain && settings.get().decor && command !== 'decor' && command !== 'settings' && !raw.includes('@');
    const outgoing = shouldDecorate ? decor.quote(config.botName, raw) : raw;
    return sock.sendMessage(chat, { text: outgoing }, { quoted: message });
  };
  try {
    const entry = commands.get(command);
    if (!entry) return await reply('Unknown command. Use ' + settings.get().prefix + 'menu.');
    if (entry.ownerOnly && !access.owner) return await reply('Owner-only command.');
    const args = text.slice(settings.get().prefix.length).trim().split(/\s+/).slice(1);
    await entry.run({ sock, message, chat, isGroup, args, reply, sender, ...access });
  } catch (error) {
    console.error('DIFASI command failed:', command, error.code || error.name);
    try { await reply(error.message || 'The command failed. Please try again.', { plain: true }); } catch (_) {}
  }
}

async function handleMessage(sock, message) {
  const chat = message.key.remoteJid;
  if (!chat || chat === 'status@broadcast' || chat.endsWith('@broadcast') || message.key.fromMe) return;
  const isGroup = chat.endsWith('@g.us');
  const sender = isGroup ? message.key.participant : chat;
  if (!sender) return;
  polls.attach(sock);
  polls.noteContact(sender, isGroup);
  if (await polls.handleVote(sock, message)) return;
  const text = moderation.messageText(message);
  if (!text) return;

  const groupSettings = moderation.group(chat);
  const violation = (groupSettings.antilink && moderation.hasLink(text)) || moderation.bannedWord(text, groupSettings.bannedWords);
  if (violation) {
    try {
      await sock.sendMessage(chat, { delete: message.key });
      const warnings = moderation.addWarning(chat, sender);
      if (warnings >= 3 && await groups.botIsAdmin(sock, chat)) {
        await sock.groupParticipantsUpdate(chat, [sender], 'remove');
        moderation.resetWarnings(chat, sender);
        await sock.sendMessage(chat, { text: 'Removed after 3 warnings: @' + sender.split('@')[0], mentions: [sender] });
      } else {
        await sock.sendMessage(chat, { text: 'Warning ' + warnings + '/3 for @' + sender.split('@')[0] + '.', mentions: [sender] });
      }
    } catch (error) {
      console.error('DIFASI moderation failed:', error.code || error.name);
    }
    return;
  }

  if (text.startsWith(config.prefix)) return;
  if (!chatbot.shouldReply(chat, isGroup)) return;
  try {
    const history = chatbot.chat(chat).history;
    const answer = await ai.chat(text, history);
    chatbot.addHistory(chat, 'user', text);
    chatbot.addHistory(chat, 'assistant', answer);
    const outgoing = settings.get().decor ? decor.quote('DIFASI AI', answer) : answer;
    await sock.sendMessage(chat, { text: outgoing }, { quoted: message });
  } catch (error) {
    console.error('DIFASI chatbot failed:', error.code || error.name);
    try {
      await sock.sendMessage(chat, { text: error.message || 'The AI chatbot is unavailable.' }, { quoted: message });
    } catch (_) {}
  }
}

async function handleGroupEvent(sock, update) {
  const chat = update.id;
  if (!chat || !chat.endsWith('@g.us')) return;
  const group = groups.getGroup(chat);
  const metadata = await sock.groupMetadata(chat);
  const groupName = metadata.subject || 'this group';
  const count = metadata.participants.length;
  if (update.action === 'add' && group.welcome) {
    for (const participant of update.participants) {
      const text = groups.fillTemplate(group.welcomeText, { user: participant.split('@')[0], group: groupName, count });
      const decorated = await swarm.send(sock, chat, text, { key: 'welcome', mentions: [participant], title: config.botName + ' - WELCOME', subtitle: groupName });
      if (!decorated) await sock.sendMessage(chat, { text, mentions: [participant] });
    }
  }
  if (update.action === 'remove' && group.goodbye) {
    for (const participant of update.participants) {
      const text = groups.fillTemplate(group.goodbyeText, { user: participant.split('@')[0], group: groupName, count });
      const decorated = await swarm.send(sock, chat, text, { key: 'goodbye', mentions: [participant], title: config.botName + ' - GOODBYE', subtitle: groupName });
      if (!decorated) await sock.sendMessage(chat, { text, mentions: [participant] });
    }
  }
}

async function handleStatusEvent(sock, message) {
  await status.handleStatus(sock, message);
}

async function handleDeletedEvent(sock, deletion) {
  await status.handleDeletedMessage(sock, deletion);
}

module.exports = { handleCommand, handleMessage, handleGroupEvent, handleStatusEvent, handleDeletedEvent };
