const sharp = require('sharp');

async function imageToSticker(buffer) {
  return sharp(buffer)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 90 })
    .toBuffer();
}

function stickerMetadata() {
  return {
    author: 'DIFASI BOT',
    pack: 'DIFASI BOT Premium Stickers'
  };
}

module.exports = { imageToSticker, stickerMetadata };
