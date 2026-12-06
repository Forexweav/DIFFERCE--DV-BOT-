const groups = require('../lib/groups');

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

  register(['gctheme'], 'Groups', false, 'Set the group wallpaper from a replied image', async ctx => {
    await requireSenderAdmin(ctx);
    await requireBotAdmin(ctx);

    const context = ctx.message.message?.extendedTextMessage?.contextInfo;
    const quotedMessage = context?.quotedMessage;
    if (!quotedMessage || !context?.stanzaId) {
      return ctx.reply('Reply to a photo with .gctheme to set the group wallpaper.');
    }

    const hasImage = (message) => {
      if (!message || typeof message !== 'object') return false;
      if (message.imageMessage) return true;
      return hasImage(message.ephemeralMessage?.message)
        || hasImage(message.viewOnceMessage?.message)
        || hasImage(message.viewOnceMessageV2?.message)
        || hasImage(message.documentWithCaptionMessage?.message);
    };
    if (!hasImage(quotedMessage)) {
      return ctx.reply('The replied message must contain a photo. Videos and stickers are not supported.');
    }

    const { downloadMediaMessage } = require('@whiskeysockets/baileys');
    if (typeof ctx.sock.setGroupWallpaper !== 'function' || typeof downloadMediaMessage !== 'function') {
      return ctx.reply('Shared group photo themes are unavailable because the theme-capable WhatsApp library did not load.');
    }

    const quoted = {
      key: {
        remoteJid: ctx.chat,
        id: context.stanzaId,
        participant: context.participant || ctx.sender,
        fromMe: false
      },
      message: quotedMessage
    };

    const image = await downloadMediaMessage(
      quoted,
      'buffer',
      {},
      {
        logger: ctx.sock.logger,
        reuploadRequest: ctx.sock.updateMediaMessage
      }
    );
    if (!Buffer.isBuffer(image) || image.length === 0) {
      throw new Error('Could not download the replied photo. Please send it again and retry.');
    }

    await ctx.sock.setGroupWallpaper(ctx.chat, image, {
      colorSchemeId: 'Emerald@Minimal',
      dimLevel: 0.15
    });
    await ctx.reply('✅ WhatsApp accepted the group photo theme request. Members using compatible WhatsApp versions should see the new wallpaper.');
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
