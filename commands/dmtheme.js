'use strict';

module.exports = function registerDirectMessageThemeCommand(register) {
  register(
    ['dmtheme'],
    'General',
    false,
    'Explain private-chat theme limitations',
    async ctx => {
      if (ctx.isGroup) {
        throw new Error('Use .gctheme in groups. WhatsApp private-chat themes are personal to each account.');
      }
      await ctx.reply(
        'ℹ️ WhatsApp private-chat themes are personal to each account. .dmtheme cannot change another person’s wallpaper or update all your contacts. Each person must set their own private-chat theme in WhatsApp. Use .gctheme for a group wallpaper where supported.'
      );
    }
  );
};
