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

function targetChatJid(rawNumber, currentChat) {
  if (!rawNumber) return currentChat;
  const digits = rawNumber.replace(/[+()\s-]/g, '');
  if (!/^\d{7,15}$/.test(digits)) {
    throw new Error('Use an international phone number with country code, 7–15 digits. Example: .dmtheme 2567XXXXXXX');
  }
  const jid = digits + '@s.whatsapp.net';
  if (jid === currentChat) return jid;
  return jid;
}

module.exports = function registerDirectMessageThemeCommand(register) {
  register(['dmtheme'], 'General', false, 'Set an experimental private-chat wallpaper; optionally target a number', async ctx => {
    if (ctx.isGroup) throw new Error('Use .gctheme in groups. .dmtheme works only from a private chat.');
    if (ctx.args.length > 1) throw new Error('Usage: reply to a photo with .dmtheme [international-phone-number].');
    const target = targetChatJid(ctx.args[0], ctx.chat);
    const image = await downloadQuotedImage(ctx);
    await setGroupWallpaper(ctx.sock, target, image, { dimLevel: 0 });
    const targetLabel = ctx.args[0] ? 'the requested number' : 'this private chat';
    await ctx.reply('📨 Experimental wallpaper-setting request sent to ' + targetLabel + '. WhatsApp acceptance and what the recipient sees are not confirmed; please verify with the recipient.');
  });
};
