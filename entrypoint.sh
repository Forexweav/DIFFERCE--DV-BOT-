#!/bin/sh
mkdir -p /data/database /data/auth_info_baileys
rm -rf /app/database /app/auth_info_baileys
ln -s /data/database /app/database
ln -s /data/auth_info_baileys /app/auth_info_baileys
if [ "$(stat -c %d /data)" = "$(stat -c %d /)" ]; then
  echo "[volume] WARNING: /data is NOT a mounted volume. WhatsApp session will be lost on restart."
else
  echo "[volume] OK: /data is a separate mounted volume."
fi
if [ -f /data/auth_info_baileys/creds.json ]; then
  echo "[volume] Saved WhatsApp session found."
else
  echo "[volume] No saved WhatsApp session yet."
fi
exec node index.js
