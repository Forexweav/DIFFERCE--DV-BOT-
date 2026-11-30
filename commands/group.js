const groups = require('../lib/groups');

const GC_THEMES = {
  blue: 'Default-Blue@Minimal',
  blueglow: 'Default-Blue@Tonal@Minimal',
  emerald: 'Emerald@Minimal',
  emeraldglow: 'Emerald@Tonal@Minimal',
  pink: 'Pink@Minimal',
  red: 'Red@Minimal',
  royal: 'Royal-Blue@Minimal',
  purple: 'Tyrian-Purple@Minimal',
  green: 'WhatsApp-Green@Minimal'
};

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

  register(['gctheme', 'setgctheme'], 'Groups', false, 'Set the chat theme for every group member', async ctx => {
    await requireSenderAdmin(ctx);
    const choice = (ctx.args[0] || '').toLowerCase();
    if (!choice || choice === 'list') {
      return ctx.reply('*Group themes*\n' + Object.keys(GC_THEMES).map(n => '.gctheme ' + n).join('\n') + '\n.gctheme color #RRGGBB');
    }
    try {
      if (choice === 'color') {
        const hex = (ctx.args[1] || '').replace('#', '');
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) return ctx.reply('Use: .gctheme color #FF0000');
        if (typeof ctx.sock.setChatThemeColor !== 'function') throw new Error('setChatThemeColor is not available');
        const argb = (0xFF000000 | parseInt(hex, 16)) >>> 0;
        await ctx.sock.setChatThemeColor(ctx.chat, {
          backgroundLightArgb: argb,
          backgroundDarkArgb: argb,
          isDoodleEnabled: false
        });
      } else {
        const themeId = GC_THEMES[choice];
        if (!themeId) return ctx.reply('Unknown theme. Send .gctheme list to see the options.');
        if (typeof ctx.sock.setChatTheme !== 'function') throw new Error('setChatTheme is not available');
        await ctx.sock.setChatTheme(ctx.chat, themeId);
      }
      await ctx.reply('Group theme applied.');
    } catch (error) {
      console.error('GCTHEME failed:', error.message);
      await ctx.reply('The theme could not be applied. This WhatsApp connection may not support chat themes yet.');
    }
  });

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
