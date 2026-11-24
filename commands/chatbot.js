const chatbot = require('../lib/chatbot');

module.exports = function registerChatbotCommands(register) {
  register(['chatbot'], 'AI', false, 'Manage automatic AI chatbot mode', async ctx => {
    const action = (ctx.args[0] || '').toLowerCase();
    if (action === 'on' || action === 'off') {
      chatbot.setEnabled(ctx.chat, action);
      return ctx.reply('Automatic AI chatbot is now ' + action + ' for this chat.');
    }
    if (action === 'status') {
      const settings = chatbot.chat(ctx.chat);
      return ctx.reply('Chatbot: ' + (settings.enabled ? 'ON' : 'OFF') + '\nScope: ' + settings.scope);
    }
    if (action === 'scope') {
      const scope = (ctx.args[1] || '').toLowerCase();
      if (!['private', 'groups', 'both'].includes(scope)) return ctx.reply('Use .chatbot scope private, groups, or both.');
      chatbot.setScope(ctx.chat, scope);
      return ctx.reply('Chatbot scope saved: ' + scope + '.');
    }
    if (action === 'reset') {
      chatbot.reset(ctx.chat);
      return ctx.reply('Chatbot conversation memory cleared.');
    }
    return ctx.reply('Use .chatbot on, .chatbot off, .chatbot status, .chatbot scope <private|groups|both>, or .chatbot reset.');
  });
};
