const groups = require('../lib/groups');
const moderation = require('../lib/moderation');

module.exports = function registerModerationCommands(register) {
  async function requireGroupAdmin(ctx) {
    if (!ctx.isGroup) throw new Error('This command works only in groups.');
    if (!await groups.senderIsAdmin(ctx.sock, ctx.chat, ctx.sender)) {
      throw new Error('Group admin permission is required.');
    }
  }

  async function requireBotAdmin(ctx) {
    if (!await groups.botIsAdmin(ctx.sock, ctx.chat)) {
      throw new Error('Make DIFASI BOT a group admin first.');
    }
  }

  register(['antilink'], 'Moderation', false, 'Turn antilink on or off', async ctx => {
    await requireGroupAdmin(ctx);
    const state = (ctx.args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(state)) return ctx.reply('Use .antilink on or .antilink off.');
    moderation.setAntilink(ctx.chat, state);
    await ctx.reply('Antilink is now ' + state + '.');
  });

  register(['antiword'], 'Moderation', false, 'Manage banned words', async ctx => {
    await requireGroupAdmin(ctx);
    const action = (ctx.args[0] || '').toLowerCase();
    const word = ctx.args[1];
    if (action === 'add' && word) {
      moderation.addWord(ctx.chat, word);
      return ctx.reply('Banned word added: ' + word);
    }
    if (action === 'remove' && word) {
      moderation.removeWord(ctx.chat, word);
      return ctx.reply('Banned word removed: ' + word);
    }
    if (action === 'list') {
      const words = moderation.group(ctx.chat).bannedWords;
      return ctx.reply(words.length ? 'Banned words:\n' + words.join(', ') : 'No banned words.');
    }
    return ctx.reply('Use .antiword add <word>, .antiword remove <word>, or .antiword list.');
  });

  register(['warn'], 'Moderation', false, 'Warn a member', async ctx => {
    await requireGroupAdmin(ctx);
    const target = groups.firstMention(ctx.message, ctx.args);
    if (!target) return ctx.reply('Mention a member or provide their number.');
    const count = moderation.addWarning(ctx.chat, target);
    if (count >= 3) {
      await requireBotAdmin(ctx);
      await ctx.sock.groupParticipantsUpdate(ctx.chat, [target], 'remove');
      moderation.resetWarnings(ctx.chat, target);
      return ctx.reply('Warning 3/3. Member removed from the group.');
    }
    await ctx.reply('Warning ' + count + '/3 for @' + target.split('@')[0] + '.', { mentions: [target] });
  });

  register(['warnings'], 'Moderation', false, 'Check a member warnings', async ctx => {
    await requireGroupAdmin(ctx);
    const target = groups.firstMention(ctx.message, ctx.args);
    if (!target) return ctx.reply('Mention a member or provide their number.');
    await ctx.reply('Warnings: ' + moderation.getWarnings(ctx.chat, target) + '/3.');
  });

  register(['resetwarn'], 'Moderation', false, 'Reset a member warnings', async ctx => {
    await requireGroupAdmin(ctx);
    const target = groups.firstMention(ctx.message, ctx.args);
    if (!target) return ctx.reply('Mention a member or provide their number.');
    moderation.resetWarnings(ctx.chat, target);
    await ctx.reply('Warnings reset.');
  });

  register(['purge'], 'Moderation', false, 'Delete a replied message', async ctx => {
    await requireGroupAdmin(ctx);
    await requireBotAdmin(ctx);
    const quoted = ctx.message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const participant = ctx.message.message?.extendedTextMessage?.contextInfo?.participant;
    if (!quoted || !participant) return ctx.reply('Reply to the message you want to delete.');
    await ctx.sock.sendMessage(ctx.chat, { delete: { remoteJid: ctx.chat, fromMe: false, id: ctx.message.message.extendedTextMessage.contextInfo.stanzaId, participant } });
    await ctx.reply('Message deleted.');
  });

  for (const [name, action] of [['lock', 'announcement'], ['unlock', 'not_announcement']]) {
    register([name], 'Moderation', false, (name === 'lock' ? 'Restrict' : 'Restore') + ' group messaging', async ctx => {
      await requireGroupAdmin(ctx);
      await requireBotAdmin(ctx);
      await ctx.sock.groupSettingUpdate(ctx.chat, action);
      await ctx.reply(name === 'lock' ? 'Only admins can send messages.' : 'All members can send messages.');
    });
  }

  register(['setdesc'], 'Moderation', false, 'Set the group description', async ctx => {
    await requireGroupAdmin(ctx);
    await requireBotAdmin(ctx);
    const text = ctx.args.join(' ').trim();
    if (!text) return ctx.reply('Provide a group description.');
    await ctx.sock.groupUpdateDescription(ctx.chat, text);
    await ctx.reply('Group description updated.');
  });

  register(['setname'], 'Moderation', false, 'Set the group name', async ctx => {
    await requireGroupAdmin(ctx);
    await requireBotAdmin(ctx);
    const text = ctx.args.join(' ').trim();
    if (!text) return ctx.reply('Provide a group name.');
    await ctx.sock.groupUpdateSubject(ctx.chat, text);
    await ctx.reply('Group name updated.');
  });
};
