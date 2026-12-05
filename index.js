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

const SOCKET_EVENTS = ['creds.update', 'connection.update', 'messages.upsert', 'group-participants.update', 'messages.delete'];
const MAX_PAIRING_ERROR_RETRIES = 3;

let activeSock = null;
let starting = false;
let reconnectTimer = null;
let reconnectAttempts = 0;

function normalizePairingNumber(value) {
  let digits = String(value || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  return digits.length >= 8 && digits.length <= 15 ? digits : '';
}

function retireSocket(sock) {
  if (!sock) return;
  for (const event of SOCKET_EVENTS) {
    try { sock.ev.removeAllListeners(event); } catch {}
  }
  try { sock.end(undefined); } catch {}
}

function scheduleReconnect(delayMs) {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startDIFASI();
  }, delayMs);
}

async function startDIFASI() {
  if (starting) return;
  starting = true;
  try {
    try {
      session.restoreSession();
    } catch (error) {
      console.error('DIFASI session restore failed:', error.message);
      process.exit(1);
    }

    retireSocket(activeSock);
    activeSock = null;

    const { state, saveCreds } = await useMultiFileAuthState(session.authFolder);
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, auth: state, printQRInTerminal: false, logger: pino({ level: 'silent' }) });
    activeSock = sock;

    let pairingRequested = false;
    let pairingErrors = 0;
    const pairingNumber = normalizePairingNumber(config.ownerNumber);

    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', async (update) => {
      if (sock !== activeSock) return;
      const { connection, lastDisconnect, qr } = update;

      if (qr && !sock.authState.creds.registered) {
        console.log('DIFASI BOT: scan the QR code below to connect WhatsApp.');
        qrcode.generate(qr, { small: true });
        if (!pairingNumber) {
          if (!pairingRequested) {
            pairingRequested = true;
            console.log('DIFASI BOT: no valid OWNER_NUMBER for a pairing code. Use the QR code.');
          }
        } else if (!pairingRequested) {
          pairingRequested = true;
          try {
            const code = await sock.requestPairingCode(pairingNumber);
            if (sock !== activeSock) return;
            console.log('DIFASI BOT pairing code: ' + code + ' (requested once for this connection attempt)');
          } catch (error) {
            pairingErrors += 1;
            console.error('DIFASI pairing code error (' + pairingErrors + '/' + MAX_PAIRING_ERROR_RETRIES + '):', error.message);
            if (pairingErrors < MAX_PAIRING_ERROR_RETRIES) pairingRequested = false;
            else console.log('DIFASI BOT: pairing code failed. Use the QR code or restart to try again.');
          }
        }
      }

      if (connection === 'open') {
        reconnectAttempts = 0;
        console.log('DIFASI BOT is connected to WhatsApp.');
        reminders.restoreReminders(sock);
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        retireSocket(sock);
        if (activeSock === sock) activeSock = null;
        if (statusCode === DisconnectReason.loggedOut) {
          console.log('DIFASI BOT logged out. Delete auth_info_baileys and restart to pair again.');
        } else if (statusCode === DisconnectReason.connectionReplaced) {
          console.log('DIFASI BOT connection replaced by another session. Not reconnecting; stop the other instance and restart.');
        } else {
          const delay = statusCode === DisconnectReason.restartRequired ? 500 : Math.min(2000 * 2 ** reconnectAttempts, 30000);
          reconnectAttempts += 1;
          console.log('DIFASI BOT reconnecting in ' + Math.round(delay / 1000) + 's (code ' + (statusCode || 'unknown') + ')...');
          scheduleReconnect(delay);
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
  } catch (error) {
    console.error('DIFASI start failed:', error.message);
    reconnectAttempts += 1;
    scheduleReconnect(Math.min(2000 * 2 ** reconnectAttempts, 30000));
  } finally {
    starting = false;
  }
}

startDIFASI();
