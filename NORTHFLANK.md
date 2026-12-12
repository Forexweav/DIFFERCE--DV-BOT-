# Deploying on Northflank

The bot is a long-running worker. It does not listen on an HTTP port.

## Setup

1. Create a **Combined service** (build + deploy) from this GitHub repository and the branch you want to run.
2. Build type: **Dockerfile**. Dockerfile path: `/Dockerfile`. Build context: `/`.
3. Add a **persistent volume** and mount it at `/data` (1 GB is plenty). On start, the container links `/app/database` and `/app/auth_info_baileys` into this volume, so the WhatsApp session, settings, polls and swarm stickers survive redeploys.
4. Add the same environment variables you used on Render. See `.env.example` for the names. Add them in Northflank's secrets/variables screen, never in Git.
5. Do not expose a public port.
6. Run **one instance only** (volumes are single-instance).

## Moving from Render

- Stop or suspend the Render service **before** starting Northflank. Two instances using the same WhatsApp session will knock each other offline.
- Keep `SESSION_ID` set for the first start, or pair again using the pairing code in the logs. After the first successful connection the session is stored on the volume.

## Checks after deploy

- Logs show `DIFASI BOT is connected to WhatsApp.`
- `.ping`, `.menu`, `.decor test`
- `.swarm test` (confirms fonts render on the card)
- Redeploy once and confirm the bot reconnects without re-pairing.
