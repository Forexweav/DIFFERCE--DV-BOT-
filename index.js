const pino = require('pino');
const qrcode = require('qrcode-terminal');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason
} = require('@whiskeysockets/baileys');
const config = require('./src/config');
const { handleCommand } = require('./src/handlers');

async function startDIFFERCE() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' })
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && !sock.authState.creds.registered) {
      console.log('DIFFERCE: scan the QR code below to connect WhatsApp.');
      qrcode.generate(qr, { small: true });

      const pairingNumber = config.ownerNumber.replace(/[^0-9]/g, '');
      if (pairingNumber) {
        try {
          const code = await sock.requestPairingCode(pairingNumber);
          console.log(`DIFFERCE pairing code: ${code}`);
        } catch (error) {
          console.error('Pairing code error:', error.message);
        }
      }
    }

    if (connection === 'open') {
      console.log('DIFFERCE is connected to WhatsApp.');
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) {
        console.log('DIFFERCE reconnecting...');
        startDIFFERCE();
      } else {
        console.log('DIFFERCE logged out. Delete auth_info_baileys and restart to pair again.');
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const message of messages) {
      if (!message.message || message.key.fromMe) continue;

      const text = message.message.conversation ||
        message.message.extendedTextMessage?.text || '';

      if (!text.startsWith(config.prefix)) continue;

      const command = text.slice(config.prefix.length).trim().split(/\s+/)[0].toLowerCase();
      const sender = message.key.participant || message.key.remoteJid;

      await handleCommand(sock, message, command, text, sender);
    }
  });
}

startDIFFERCE();
