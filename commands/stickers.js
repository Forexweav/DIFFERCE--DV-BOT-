const sticker = require('../lib/sticker');

module.exports = function registerStickerCommands(register) {
  async function getQuotedMedia(ctx) {
    const context = ctx.message.message?.extendedTextMessage?.contextInfo;
    const quoted = context?.quotedMessage;
    if (!quoted) return null;
    if (quoted.imageMessage) return { type: 'image', message: quoted };
    if (quoted.videoMessage) return { type: 'video', message: quoted };
    return null;
  }

  register(['sticker', 's'], 'Stickers', false, 'Turn a replied image or video into a sticker', async ctx => {
    const media = await getQuotedMedia(ctx);
    if (!media) return ctx.reply('Reply to an image or short video, then use .sticker.');
    await ctx.reply('Creating premium sticker...');
    const buffer = await ctx.sock.downloadMediaMessage(media.message);
    if (media.type === 'image') {
      const webp = await sticker.imageToSticker(buffer);
      await ctx.sock.sendMessage(ctx.chat, {
        sticker: webp,
        ...sticker.stickerMetadata()
      }, { quoted: ctx.message });
      return;
    }
    await ctx.sock.sendMessage(ctx.chat, {
      sticker: buffer,
      ...sticker.stickerMetadata()
    }, { quoted: ctx.message });
  });
};
