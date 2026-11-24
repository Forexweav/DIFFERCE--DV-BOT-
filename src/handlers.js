const config = require('./config');
const menuText = require('./menu');

function normalizeNumber(number) {
  return String(number).replace(/[^0-9]/g, '');
}

async function sendReply(sock, message, text) {
  await sock.sendMessage(message.key.remoteJid, { text }, { quoted: message });
}

async function handleCommand(sock, message, command, fullText, sender) {
  const isOwner = normalizeNumber(sender) === normalizeNumber(config.ownerNumber);

  switch (command) {
    case 'menu':
      await sendReply(sock, message, menuText());
      break;

    case 'ping':
      await sendReply(sock, message, `🏓 *${config.botName} Pong!*\n\nBot is active.`);
      break;

    case 'alive':
      await sendReply(sock, message, `✅ *${config.botName} is alive and running.*`);
      break;

    case 'owner':
      await sendReply(sock, message, `👑 *Owner:* ${config.ownerNumber}\n\n${config.channelName}\n${config.channelLink}`);
      break;

    case 'setprefix':
      if (!isOwner) {
        await sendReply(sock, message, '❌ Owner only command.');
        break;
      }
      const newPrefix = fullText.split(/\s+/)[1];
      if (!newPrefix) {
        await sendReply(sock, message, 'Usage: .setprefix <new-prefix>');
        break;
      }
      config.prefix = newPrefix;
      await sendReply(sock, message, `✅ Command prefix updated to: ${newPrefix}`);
      break;

    default:
      await sendReply(sock, message, `Unknown command. Use ${config.prefix}menu to see available commands.`);
  }
}

module.exports = { handleCommand };
