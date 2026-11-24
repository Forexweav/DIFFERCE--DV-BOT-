# DIFASI BOT AI

DIFASI BOT supports AI chat, image generation, and an automatic chatbot mode through an OpenAI-compatible API.

## AI commands

- `.ai <question or prompt>` — Ask DIFASI BOT AI a question.
- `.imagine <image description>` — Generate an AI image.

## Automatic chatbot

- `.chatbot on` — Enable automatic replies in the current chat.
- `.chatbot off` — Disable automatic replies in the current chat.
- `.chatbot status` — View chatbot state and scope.
- `.chatbot scope private|groups|both` — Choose where the chatbot replies.
- `.chatbot reset` — Clear the chat conversation memory.

Messages beginning with `.` are handled as commands and are not sent to the AI.

## Free AI provider: Groq

1. Create an account at https://console.groq.com.
2. Create an API key at https://console.groq.com/keys.
3. Add these variables in your hosting dashboard:

```env
OPENAI_API_KEY=your_groq_key
OPENAI_API_URL=https://api.groq.com/openai/v1
OPENAI_MODEL=llama-3.1-8b-instant
```

4. Restart or redeploy DIFASI BOT.

## Free AI provider: OpenRouter

1. Create an account at https://openrouter.ai.
2. Create an API key at https://openrouter.ai/keys.
3. Add these variables in your hosting dashboard:

```env
OPENAI_API_KEY=your_openrouter_key
OPENAI_API_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=meta-llama/llama-3.1-8b-instruct:free
```

4. Restart or redeploy DIFASI BOT.

## Notes

- Do not commit any API key to GitHub.
- Free provider limits, model names, and availability can change; use the provider dashboard if a model is unavailable.
- Image generation may require a provider that supports image generation; Groq and OpenRouter free text models may not support `.imagine`.
- The bot reads these settings from the hosting environment at runtime.

## Environment settings

Set these in your hosting dashboard or before starting the bot:

```env
OPENAI_API_KEY=your_api_key
OPENAI_API_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

Do not put your API key directly in the repository. The key is read from the hosting environment at runtime.
