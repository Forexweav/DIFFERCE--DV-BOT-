const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');
const { stickerMetadata } = require('../lib/sticker');

const SOURCE = path.join(process.cwd(), 'assets', 'premium-sticker-sheet.png');
const OUTPUT = path.join(process.cwd(), 'assets', 'premium-stickers');

const stickers = [
  ['splash', 'water'],
  ['mega-wave', 'water'],
  ['water-drop', 'water'],
  ['love-you', 'water'],
  ['fire-on', 'fire'],
  ['king-fire', 'fire'],
  ['cool-bro', 'fire'],
  ['i-love-you', 'fire'],
  ['friendship', 'fire'],
  ['fire-water', 'fire'],
  ['boss', 'fire'],
  ['good-job', 'fire'],
  ['enter-fire', 'fire'],
  ['water-tornado', 'water'],
  ['fire-storm', 'fire'],
  ['dragon-power', 'fire']
];

let ready = false;

async function prepareStickers() {
  if (ready) return;
  await fs.mkdir(OUTPUT, { recursive: true });
  const metadata = await sharp(SOURCE).metadata();
  if (!metadata.width || !metadata.height) throw new Error('Invalid sticker sheet image.');
  const top = Math.round(metadata.height * 0.089);
  const left = 0;
  const cellWidth = Math.floor(metadata.width / 4);
  const cellHeight = Math.floor((metadata.height - top) / 4);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const index = row * 4 + col;
      const [name] = stickers[index];
      const inset = 5;
      const image = await sharp(SOURCE)
        .extract({
          left: left + col * cellWidth + inset,
          top: top + row * cellHeight + inset,
          width: cellWidth - inset * 2,
          height: cellHeight - inset * 2
        })
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 85 })
        .toBuffer();
      await fs.writeFile(path.join(OUTPUT, `${name}.webp`), image);
    }
  }
  ready = true;
}

async function sendSticker(ctx, name) {
  const file = path.join(OUTPUT, `${name}.webp`);
  const buffer = await fs.readFile(file);
  return ctx.sock.sendMessage(ctx.chat, { sticker: buffer, mimetype: 'image/webp', ...stickerMetadata() }, { quoted: ctx.message });
}

module.exports = function registerPremiumStickers(register) {
  const menu = () => {
    const names = stickers.map(([name, type], index) => `${index + 1}. ${name} (${type})`).join('\n');
    return '🔥 DIFASI PREMIUM STICKERS 💦\n\n' + names + '\n\nUse:\n.fire king-fire\n.water mega-wave';
  };
  register(['premiumstickers'], 'Stickers', false, 'Show premium sticker menu', async ctx => ctx.reply(menu()));
  for (const category of ['fire', 'water']) {
    register([category], 'Stickers', false, `Send a premium ${category} sticker`, async ctx => {
      const selection = (ctx.args[0] || '').toLowerCase();
      if (!selection || selection === 'menu') return ctx.reply(menu());
      const selected = stickers.find(([name, type]) => name === selection && type === category);
      if (!selected) return ctx.reply('❌ Sticker not found. Use .' + category + ' menu.');
      await prepareStickers();
      return sendSticker(ctx, selected[0]);
    });
  }
};
