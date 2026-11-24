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

## Environment settings

Set these in your hosting dashboard or before starting the bot:

```env
OPENAI_API_KEY=your_api_key
OPENAI_API_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

Do not put your API key directly in the repository. The key is read from the hosting environment at runtime.
