const groups = require('../lib/groups');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { setGroupWallpaper } = require('../lib/chat-theme-protocol');

const MAX_GROUP_WALLPAPER_BYTES = 10 * 1024 * 1024;

async function downloadQuotedImage(ctx) {
  const contextInfo = ctx.message?.message?.extendedTextMessage?.contextInfo;
  const quoted = contextInfo?.quotedMessage;
  if (!quoted) throw new Error('Reply directly to a photo with .gctheme.');
  if (quoted.viewOnceMessage || quoted.viewOnceMessageV2 || quoted.viewOnceMessageV2Extension) {
    throw new Error('View-once photos are not supported.');
  }
  const image = quoted.imageMessage;
  if (!image) throw new Error('The replied message must contain a photo. Videos, stickers, and documents are not supported.');
  if (image.fileLength && Number(image.fileLength) > MAX_GROUP_WALLPAPER_BYTES) {
    throw new Error('The photo is too large. Please use an image up to 10 MB.');
  }
  const stream = await downloadContentFromMessage(image, 'image');
  const chunks = [];
  let total = 0;
  for await (const chunk of stream) {
    total += chunk.length;
    if (total > MAX_GROUP_WALLPAPER_BYTES) {
      stream.destroy();
      throw new Error('The photo is too large. Please use an image up to 10 MB.');
    }
    chunks.push(chunk);
  }
  if (!total) throw new Error('WhatsApp returned an empty photo. Please try another image.');
  return Buffer.concat(chunks, total);
}

module.exports = function registerGroupCommands(register) {
  function requireGroup(ctx) {
    if (!ctx.isGroup) throw new Error('This command works only in groups.');
  }

  async function requireSenderAdmin(ctx) {
    requireGroup(ctx);
    if (!await groups.senderIsAdmin(ctx.sock, ctx.chat, ctx.sender)) {
      throw new Error('Group admin permission is required.');
    }
  }

  async function requireBotAdmin(ctx) {
    requireGroup(ctx);
    if (!await groups.botIsAdmin(ctx.sock, ctx.chat)) {
      throw new Error('Make DIFASI BOT a group admin first.');
    }
  }

  for (const [name, field] of [['welcome', 'welcome'], ['goodbye', 'goodbye']]) {
    register([name], 'Groups', false, 'Turn ' + name + ' messages on or off', async ctx => {
      await requireSenderAdmin(ctx);
      const state = (ctx.args[0] || '').toLowerCase();
      if (!['on', 'off'].includes(state)) return ctx.reply('Use .' + name + ' on or .' + name + ' off.');
      groups.updateGroup(ctx.chat, { [field]: state === 'on' });
      await ctx.reply(name[0].toUpperCase() + name.slice(1) + ' messages are now ' + state + '.');
    });
  }

  for (const [name, field] of [['setwelcome', 'welcomeText'], ['setgoodbye', 'goodbyeText']]) {
    register([name], 'Groups', false, 'Set the ' + name.slice(3) + ' message', async ctx => {
      await requireSenderAdmin(ctx);
      const text = ctx.args.join(' ').trim();
      if (!text) return ctx.reply('Provide a message. Example: .' + name + ' Welcome @user to {group}!');
      groups.updateGroup(ctx.chat, { [field]: text });
      await ctx.reply(name.slice(3)[0].toUpperCase() + name.slice(4) + ' message saved.');
    });
  }

  register(['groupinfo'], 'Groups', false, 'Show group information', async ctx => {
    requireGroup(ctx);
    const metadata = await ctx.sock.groupMetadata(ctx.chat);
    const admins = metadata.participants.filter(item => item.admin).length;
    await ctx.reply([
      '*Group information*',
      'Name: ' + (metadata.subject || 'Unknown'),
      'Members: ' + metadata.participants.length,
      'Admins: ' + admins,
      'Description: ' + (metadata.desc || 'None')
    ].join('\n'));
  });

  register(['tagall'], 'Groups', false, 'Mention every group member', async ctx => {
    await requireSenderAdmin(ctx);
    const metadata = await ctx.sock.groupMetadata(ctx.chat);
    const mentions = metadata.participants.map(item => item.id);
    const note = ctx.args.join(' ') || 'Attention everyone.';
    await ctx.sock.sendMessage(ctx.chat, { text: note, mentions }, { quoted: ctx.message });
  });

  register(['gctheme'], 'Groups', false, 'Set the shared group wallpaper from a replied photo', async ctx => {
    await requireSenderAdmin(ctx);
    await requireBotAdmin(ctx);
    const image = await downloadQuotedImage(ctx);
    await setGroupWallpaper(ctx.sock, ctx.chat, image, { dimLevel: 0 });
    await ctx.reply('📨 The shared group wallpaper request was sent. WhatsApp acceptance is not confirmed yet, so please check the group on a supported WhatsApp version. Members using older versions may not see the change.');
  });

  register(['hidetag'], 'Groups', false, 'Send a message with hidden mentions', async ctx => {
    await requireSenderAdmin(ctx);
    const metadata = await ctx.sock.groupMetadata(ctx.chat);
    const mentions = metadata.participants.map(item => item.id);
    const text = ctx.args.join(' ') || 'Hidden mention.';
    await ctx.sock.sendMessage(ctx.chat, { text, mentions }, { quoted: ctx.message });
  });

  for (const [name, action] of [['kick', 'remove'], ['promote', 'promote'], ['demote', 'demote']]) {
    register([name], 'Groups', false, action[0].toUpperCase() + action.slice(1) + ' a member', async ctx => {
      await requireSenderAdmin(ctx);
      await requireBotAdmin(ctx);
      const target = groups.firstMention(ctx.message, ctx.args);
      if (!target) return ctx.reply('Mention a member or provide their number.');
      await ctx.sock.groupParticipantsUpdate(ctx.chat, [target], action);
      await ctx.reply('Action completed: ' + action + '.');
    });
  }

  register(['add'], 'Groups', false, 'Add a member by phone number', async ctx => {
    await requireSenderAdmin(ctx);
    await requireBotAdmin(ctx);
    const number = (ctx.args[0] || '').replace(/\+/g, '');
    if (!/^\d{7,15}$/.test(number)) return ctx.reply('Provide one international phone number, 7–15 digits.');
    await ctx.sock.groupParticipantsUpdate(ctx.chat, [number + '@s.whatsapp.net'], 'add');
    await ctx.reply('Add request sent for +' + number + '.');
  });

  register(['poll'], 'Groups', false, 'Create a group poll', async ctx => {
    requireGroup(ctx);
    const parts = ctx.args.join(' ').split('|').map(item => item.trim()).filter(Boolean);
    if (parts.length < 3) return ctx.reply('Use: .poll Question | Option 1 | Option 2');
    const [question, ...options] = parts;
    if (options.length > 12) return ctx.reply('Use 12 options or fewer.');
    await ctx.sock.sendMessage(ctx.chat, {
      poll: { name: question, values: options, selectableCount: 1 }
    }, { quoted: ctx.message });
  });
};
