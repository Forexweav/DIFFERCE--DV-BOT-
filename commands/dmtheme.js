'use strict';

const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { setGroupWallpaper } = require('../lib/chat-theme-protocol');

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

async function downloadQuotedImage(ctx) {
  const contextInfo = ctx.message?.message?.extendedTextMessage?.contextInfo;
  const quoted = contextInfo?.quotedMessage;
  if (!quoted) throw new Error('Reply directly to a photo with .dmtheme.');
  if (quoted.viewOnceMessage || quoted.viewOnceMessageV2 || quoted.viewOnceMessageV2Extension) {
    throw new Error('View-once photos are not supported.');
  }
  const image = quoted.imageMessage;
  if (!image) throw new Error('The replied message must contain a photo.');
  if (image.fileLength && Number(image.fileLength) > MAX_IMAGE_BYTES) {
    throw new Error('The photo is too large. Please use an image up to 10 MB.');
  }

  const stream = await downloadContentFromMessage(image, 'image');
  const chunks = [];
  let total = 0;
  for await (const chunk of stream) {
    total += chunk.length;
    if (total > MAX_IMAGE_BYTES) {
      stream.destroy();
      throw new Error('The photo is too large. Please use an image up to 10 MB.');
    }
    chunks.push(chunk);
  }
  if (!total) throw new Error('WhatsApp returned an empty photo. Please try another image.');
  return Buffer.concat(chunks, total);
}

module.exports = function registerDirectMessageThemeCommand(register) {
  register(['dmtheme'], 'General', false, 'Experiment with a custom wallpaper in this private chat', async ctx => {
    if (ctx.isGroup) throw new Error('Use .gctheme in groups. .dmtheme works only in a private chat.');
    const image = await downloadQuotedImage(ctx);
    await setGroupWallpaper(ctx.sock, ctx.chat, image, { dimLevel: 0 });
    await ctx.reply('📨 Experimental private-chat wallpaper request sent for this chat only. WhatsApp acceptance is not confirmed; please check this chat on your phone.');
  });
};
