# DIFASI BOT Multi-Session Support

DIFASI BOT can restore a previously paired WhatsApp session from a secure `SESSION_ID` environment variable.

## How it works

1. Pair the bot once using the QR code or pairing code.
2. Export the contents of `auth_info_baileys/creds.json` as Base64.
3. Set that Base64 value as `SESSION_ID` in your hosting dashboard.
4. Restart the bot. It restores the session automatically.

## Environment variable

```env
SESSION_ID=your_base64_encoded_baileys_credentials
```

## Security

- Never commit `SESSION_ID`, `creds.json`, or the `auth_info_baileys` folder to GitHub.
- Store `SESSION_ID` only in your hosting provider secret settings.
- If the session becomes invalid, remove `SESSION_ID`, delete `auth_info_baileys`, and pair again.

DIFASI BOT will not overwrite an existing valid session when `SESSION_ID` is present.
