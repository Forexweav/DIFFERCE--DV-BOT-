const ai = require('../lib/ai');

module.exports = function registerAICommands(register) {
  register(['ai', 'ask'], 'AI', false, 'Ask DIFASI BOT AI a question', async ctx => {
    const prompt = ctx.args.join(' ').trim();
    if (!prompt) return ctx.reply('Use .ai <question or prompt>.');
    await ctx.reply('Thinking...');
    const answer = await ai.chat(prompt);
    await ctx.reply('*DIFASI BOT AI*\n\n' + answer);
  });

  register(['imagine', 'image'], 'AI', false, 'Generate an AI image', async ctx => {
    const prompt = ctx.args.join(' ').trim();
    if (!prompt) return ctx.reply('Use .imagine <image description>.');
    await ctx.reply('Generating image...');
    const url = await ai.image(prompt);
    if (!url) return ctx.reply('No image URL was returned.');
    await ctx.sock.sendMessage(ctx.chat, { image: { url }, caption: 'DIFASI BOT AI image' }, { quoted: ctx.message });
  });
};
