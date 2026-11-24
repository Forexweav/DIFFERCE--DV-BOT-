const fs = require('fs');
const path = require('path');

const authFolder = path.join(process.cwd(), 'auth_info_baileys');

function restoreSession() {
  const sessionId = process.env.SESSION_ID;
  if (!sessionId) return false;
  if (fs.existsSync(path.join(authFolder, 'creds.json'))) return false;

  let decoded;
  try {
    decoded = Buffer.from(sessionId.replace(/^DIFASI-/, ''), 'base64').toString('utf8');
  } catch {
    throw new Error('SESSION_ID is not valid Base64.');
  }

  let creds;
  try {
    creds = JSON.parse(decoded);
  } catch {
    throw new Error('SESSION_ID does not contain valid Baileys credentials.');
  }

  if (!creds || typeof creds !== 'object' || !creds.noiseKey) {
    throw new Error('SESSION_ID does not contain valid Baileys credentials.');
  }

  fs.mkdirSync(authFolder, { recursive: true });
  fs.writeFileSync(path.join(authFolder, 'creds.json'), JSON.stringify(creds, null, 2));
  return true;
}

function clearSession() {
  fs.rmSync(authFolder, { recursive: true, force: true });
}

module.exports = { restoreSession, clearSession, authFolder };
