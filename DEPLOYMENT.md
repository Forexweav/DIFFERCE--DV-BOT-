# DIFASI BOT Deployment

## Start command

```bash
npm install
npm start
```

DIFASI BOT requires Node.js 18 or newer.

## Required environment variables

```env
OWNER_NUMBER=256759274861
PREFIX=.
```

## Optional environment variables

```env
SESSION_ID=your_base64_encoded_baileys_credentials
OPENAI_API_KEY=your_api_key
OPENAI_API_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
DOWNLOADER_API_URL=https://your-downloader-api.example.com/
```

## Security

Never commit these values to GitHub:

- `SESSION_ID`
- `OPENAI_API_KEY`
- `auth_info_baileys`
- `database`

Set secrets in your hosting provider dashboard instead.

## WhatsApp connection

On first launch, scan the QR code shown in the hosting logs or use the pairing code sent to `OWNER_NUMBER`.

After pairing, set `SESSION_ID` if you want the bot to restore its session automatically after restarts.

## DIFASI BOT

Owner: +256759274861  
Channel: https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p
