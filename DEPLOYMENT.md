# DIFASI BOT deployment

## Required environment variables

Set these in your hosting dashboard:

```env
OWNER_NUMBER=256759274861
PREFIX=.
```

## Optional environment variables

```env
SESSION_ID=
OPENAI_API_KEY=
OPENAI_API_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
DOWNLOADER_API_URL=
```

## Free AI providers

DIFASI BOT works with OpenAI-compatible APIs.

### Groq

```env
OPENAI_API_KEY=your_groq_key
OPENAI_API_URL=https://api.groq.com/openai/v1
OPENAI_MODEL=llama-3.1-8b-instant
```

### OpenRouter

```env
OPENAI_API_KEY=your_openrouter_key
OPENAI_API_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=meta-llama/llama-3.1-8b-instruct:free
```

Set the variables in your hosting dashboard, then restart or redeploy the bot. Never commit API keys to GitHub.

## Deployment

1. Import the GitHub repository into your hosting provider.
2. Add the environment variables above.
3. Start the bot with `npm start`.
4. Scan the WhatsApp QR code if no `SESSION_ID` is supplied.
5. Send `.menu` in WhatsApp to verify DIFASI BOT is running.

## Security

- Never commit `.env`, API keys, or WhatsApp session credentials.
- Keep `SESSION_ID` private; it contains WhatsApp login credentials.
- Rotate any key that has been exposed.
