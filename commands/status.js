const status = require('../lib/status');

module.exports = function registerStatusCommands(register) {
  for (const [name, field] of [['autoview', 'autoview'], ['autoreact', 'autoreact'], ['antidelete', 'antidelete']]) {
    register([name], 'Status', true, 'Turn ' + name + ' on or off', async ctx => {
      const state = (ctx.args[0] || '').toLowerCase();
      if (!['on', 'off'].includes(state)) return ctx.reply('Use .' + name + ' on or .' + name + ' off.');
      status.updateSettings({ [field]: state === 'on' });
      await ctx.reply(name[0].toUpperCase() + name.slice(1) + ' is now ' + state + '.');
    });
  }

  register(['setautoreact'], 'Status', true, 'Set the automatic status reaction emoji', async ctx => {
    const emoji = (ctx.args[0] || '').trim();
    if (!emoji || emoji.length > 8) return ctx.reply('Provide one emoji, for example: .setautoreact ❤️');
    status.updateSettings({ autoreactEmoji: emoji });
    await ctx.reply('Automatic status reaction saved: ' + emoji);
  });

  register(['statussettings'], 'Status', true, 'Show status tool settings', ctx => {
    const settings = status.getSettings();
    ctx.reply([
      '*Status settings*',
      'Auto view: ' + (settings.autoview ? 'on' : 'off'),
      'Auto react: ' + (settings.autoreact ? 'on' : 'off'),
      'Reaction emoji: ' + settings.autoreactEmoji,
      'Anti-delete: ' + (settings.antidelete ? 'on' : 'off')
    ].join('\n'));
  });
};
