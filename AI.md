# DIFASI BOT AI

DIFASI BOT supports AI chat and image generation through an OpenAI-compatible API.

## Commands

- `.ai <question or prompt>` — Ask DIFASI BOT AI a question.
- `.imagine <image description>` — Generate an AI image.

## Environment settings

Set these in your hosting dashboard or before starting the bot:

```env
OPENAI_API_KEY=your_api_key
OPENAI_API_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

Do not put your API key directly in the repository. The key is read from the hosting environment at runtime.
