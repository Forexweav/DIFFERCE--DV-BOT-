const pino = require('pino');
const qrcode = require('qrcode-terminal');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason
} = require('@whiskeysockets/baileys');
const config = require('./src/config');
const reminders = require('./lib/reminders');
const session = require('./lib/session');
const { handleCommand, handleMessage, handleGroupEvent, handleStatusEvent, handleDeletedEvent } = require('./src/handlers');

async function startDIFASI() {
  try {
    session.restoreSession();
  } catch (error) {
    console.error('DIFASI session restore failed:', error.message);
    process.exit(1);
  }

  const { state, saveCreds } = await useMultiFileAuthState(session.authFolder);
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, printQRInTerminal: false, logger: pino({ level: 'silent' }) });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr && !sock.authState.creds.registered) {
      console.log('DIFASI BOT: scan the QR code below to connect WhatsApp.');
      qrcode.generate(qr, { small: true });
      // Pairing is opt-in for staging. OWNER_NUMBER remains an authorization identity only.
      // Leave PAIRING_NUMBER unset to use the existing QR flow without requesting a code.
      const pairingNumber = (process.env.PAIRING_NUMBER || '').replace(/[^0-9]/g, '');
      if (pairingNumber) {
        try {
          const code = await sock.requestPairingCode(pairingNumber);
          console.log('DIFASI BOT pairing code: ' + code);
        } catch (error) {
          console.error('Pairing code error:', error.message);
        }
      }
    }
    if (connection === 'open') {
      console.log('DIFASI BOT is connected to WhatsApp.');
      reminders.restoreReminders(sock);
    }
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) {
        console.log('DIFASI BOT reconnecting...');
        startDIFASI();
      } else {
        console.log('DIFASI BOT logged out. Delete auth_info_baileys and restart to pair again.');
      }
    }
  });
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    for (const message of messages) {
      if (!message.message) continue;
      if (message.key.remoteJid === 'status@broadcast') {
        await handleStatusEvent(sock, message);
        continue;
      }
      if (type !== 'notify' || message.key.fromMe) continue;
      await handleMessage(sock, message);
      const text = message.message.conversation || message.message.extendedTextMessage?.text || '';
      if (!text.startsWith(config.prefix)) continue;
      const command = text.slice(config.prefix.length).trim().split(/\s+/)[0].toLowerCase();
      const sender = message.key.participant || message.key.remoteJid;
      await handleCommand(sock, message, command, text, sender);
    }
  });
  sock.ev.on('group-participants.update', async (update) => {
    try { await handleGroupEvent(sock, update); }
    catch (error) { console.error('DIFASI group event failed:', error.code || error.name); }
  });
  sock.ev.on('messages.delete', async (deletion) => {
    try { await handleDeletedEvent(sock, deletion); }
    catch (error) { console.error('DIFASI anti-delete failed:', error.code || error.name); }
  });
}

startDIFASI();
