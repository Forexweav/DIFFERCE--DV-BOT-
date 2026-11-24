# DIFFERCE WhatsApp Bot

DIFFERCE is a simple WhatsApp bot built with Baileys.

## Commands

- `.menu` — Show the command menu
- `.ping` — Check bot response
- `.alive` — Check bot status
- `.owner` — Show owner and channel details
- `.setprefix <prefix>` — Change the command prefix (owner only)

## Configuration

Owner details are stored in `src/config.js`:

- Owner WhatsApp number: `+256759274861`
- Channel: https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p
- Command prefix: `.`

## Local setup

```bash
npm install
npm start
```

Scan the QR code or use the pairing code shown in the terminal to connect WhatsApp.

## Render deployment

1. Push this repository to GitHub.
2. Create a new Web Service on Render.
3. Connect the GitHub repository.
4. Use `npm install` as the build command.
5. Use `npm start` as the start command.
6. Deploy.

WhatsApp session files are stored in `auth_info_baileys` and are excluded from Git.
