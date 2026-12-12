'use strict';

const sharp = require('sharp');

const TILE_SIZE = 400;
const MAX_MEMBERS = 9;
const COLUMNS = 3;

function mentionedJids(message) {
  const context = message.message?.extendedTextMessage?.contextInfo;
  return Array.isArray(context?.mentionedJid) ? context.mentionedJid : [];
}

function displayName(jid) {
  return '@' + String(jid || '').split('@')[0];
}

function displayNumber(jid) {
  return '+' + String(jid || '').split('@')[0].replace(/\D/g, '');
}

async function downloadProfilePicture(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image');
    if (!url) return null;
    const response = await fetch(url);
    if (!response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    return buffer.length ? buffer : null;
  } catch {
    return null;
  }
}

function placeholderTile(index) {
  const svg = `<svg width="${TILE_SIZE}" height="${TILE_SIZE}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#1f2a44"/><text x="50%" y="47%" font-family="Arial, sans-serif" font-size="90" fill="#8ab4ff" text-anchor="middle">👤</text><text x="50%" y="72%" font-family="Arial, sans-serif" font-size="42" fill="#ffffff" text-anchor="middle">No photo</text><text x="50%" y="88%" font-family="Arial, sans-serif" font-size="34" fill="#8ab4ff" text-anchor="middle">${index}</text></svg>`;
  return Buffer.from(svg);
}

async function buildGallery(members) {
  const rows = Math.ceil(members.length / COLUMNS);
  const width = COLUMNS * TILE_SIZE;
  const height = rows * TILE_SIZE;
  const composites = [];

  for (let index = 0; index < members.length; index++) {
    const member = members[index];
    const left = (index % COLUMNS) * TILE_SIZE;
    const top = Math.floor(index / COLUMNS) * TILE_SIZE;
    const tile = member.picture
      ? await sharp(member.picture).resize(TILE_SIZE, TILE_SIZE, { fit: 'cover' }).png().toBuffer()
      : await sharp(placeholderTile(index + 1)).png().toBuffer();

    composites.push({ input: tile, left, top });
  }

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 15, g: 23, b: 42 }
    }
  }).composite(composites).jpeg({ quality: 85 }).toBuffer();
}

function buildCaption(members) {
  const lines = ['*👥 Multi Profile Picture Fetch*', ''];

  members.forEach((member, index) => {
    const status = member.picture ? '🖼️ Available' : '🚫 Unavailable/private';
    lines.push(`${index + 1}. ${displayName(member.jid)}\n📱 ${displayNumber(member.jid)}\n${status}`);
  });

  const fetched = members.filter(member => member.picture).length;
  lines.push('', `✅ Successfully fetched: ${fetched}`);
  lines.push(`🚫 Unavailable/private: ${members.length - fetched}`);
  lines.push('📱 Long-press a number to copy it.');

  return lines.join('\n').slice(0, 1000);
}

module.exports = register => {
  register(['pp', 'profilepictures'], 'Utilities', false, 'Fetch group or chat profile pictures', async ctx => {
    const { sock, message, chat, isGroup, args, reply } = ctx;
    let targets = [];

    if (isGroup && args[0]?.toLowerCase() === 'all') {
      const metadata = await sock.groupMetadata(chat);
      targets = metadata.participants.map(participant => participant.id).slice(0, MAX_MEMBERS);
    } else {
      targets = mentionedJids(message).slice(0, MAX_MEMBERS);
    }

    if (!isGroup && !targets.length) targets = [chat];
    if (!targets.length) return reply('Mention up to 9 members, or use `.pp all` in a group.');

    const members = [];
    for (const jid of targets) {
      const picture = await downloadProfilePicture(sock, jid);
      members.push({ jid, picture });
    }

    const gallery = await buildGallery(members);
    await sock.sendMessage(chat, {
      image: gallery,
      caption: buildCaption(members),
      mentions: members.map(member => member.jid)
    }, { quoted: message });
  });
};
