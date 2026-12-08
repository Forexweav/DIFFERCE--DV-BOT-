<p align="center">
  <img src="assets/forex-weaver-animated.svg" alt="Animated 𝐅❼ℜᴇˣ ᵂᴇᴬｖᴱᖇ📊📈📉 FOREX WEAVER banner" width="100%">
</p>

<h1 align="center">𝐅❼ℜᴇˣ ᵂᴇᴬｖᴱᖇ 📊📈</h1>
<p align="center"><strong>WhatsApp Multi-Device Automation • Group Tools • Status Utilities</strong></p>

<p align="center">
  <a href="https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p"><img alt="WhatsApp Channel" src="https://img.shields.io/badge/WhatsApp-Join%20the%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
  <a href="https://github.com/Forexweav/DIFFERCE--DV-BOT-"><img alt="GitHub Repository" src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github"></a>
</p>

<p align="center">
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white">
  <img alt="Baileys 6.7" src="https://img.shields.io/badge/Baileys-6.7.x-25D366?style=flat-square">
  <img alt="WhatsApp Multi Device" src="https://img.shields.io/badge/WhatsApp-Multi--Device-25D366?style=flat-square&logo=whatsapp&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-CommonJS-F7DF1E?style=flat-square&logo=javascript&logoColor=111">
</p>

---

## ✨ About

FOREX WEAVER is the community identity for this WhatsApp automation project. The repository currently contains a Node.js starter built with the Baileys library, with command handling, group utilities, status automation and general-purpose tools.

> **Project status:** This is a starter implementation, not a finished multi-session platform. Features listed below reflect the code and documentation currently present in this repository.

## 🚀 Deployment center

| Resource | What you'll find |
| --- | --- |
| [Installation & deployment guide](DEPLOYMENT.md) | Setup notes and hosting considerations |
| [Environment template](.env.example) | Configuration variable reference |
| [Repository source](https://github.com/Forexweav/DIFFERCE--DV-BOT-) | Application code and updates |
| [WhatsApp community channel](https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p) | Follow FOREX WEAVER updates |

**Hosting note:** The current `render.yaml` is a legacy draft. The application does not currently expose an HTTP listener, so do not deploy it as a web service without first adapting the hosting configuration. Use a long-running worker/container and persistent storage for WhatsApp authentication data.

## 🔗 Pair your bot

This repository does **not** currently include a published online pairing website.

To connect locally:

1. Install Node.js 18 or newer.
2. Install project dependencies with `npm install`.
3. Set your own `OWNER_NUMBER` and `PREFIX` environment variables.
4. Start the bot with `npm start`.
5. Follow the terminal QR/pairing flow and link the device through WhatsApp → Linked devices.

Example:

```bash
git clone https://github.com/Forexweav/DIFFERCE--DV-BOT-.git
cd DIFFERCE--DV-BOT-
npm install
export OWNER_NUMBER=YOUR_INTERNATIONAL_NUMBER
export PREFIX=.
npm start
```

Keep your WhatsApp authentication folder private and persistent. Never commit session files, access tokens or API keys.

## 🧩 Features currently present

### Core
- Command prefix configuration.
- Menu, ping, alive and owner information commands.
- Owner-only prefix configuration.

### Group tools
- Welcome and goodbye message toggles and custom text.
- Group information.
- Tag all members and hidden mentions.
- Kick, promote, demote and add member actions.
- Group polls.

### Status tools
- Automatic status viewing toggle.
- Automatic status reaction toggle and reaction emoji setting.
- Anti-delete setting.
- Status settings display.

### Utilities
- Mathematical expression calculator.
- QR-code image generation.
- URL shortening through is.gd.
- Time display for an IANA timezone.
- Base64 encoding and decoding.
- Personal reminders: create, list and delete.

## ⌨️ Command quick reference

| Area | Commands |
| --- | --- |
| Core | `.menu`, `.ping`, `.alive`, `.owner`, `.setprefix !` |
| Groups | `.welcome on/off`, `.goodbye on/off`, `.setwelcome <text>`, `.setgoodbye <text>`, `.groupinfo`, `.tagall [message]`, `.hidetag [message]`, `.kick @user`, `.promote @user`, `.demote @user`, `.add <number>`, `.poll Question | Option 1 | Option 2` |
| Status | `.autoview on/off`, `.autoreact on/off`, `.setautoreact <emoji>`, `.antidelete on/off`, `.statussettings` |
| Utilities | `.calc <expression>`, `.qr <text>`, `.shorturl <link>`, `.time [timezone]`, `.base64 encode/decode <text>`, `.remind <time> <text>`, `.reminders`, `.delreminder <id>` |

See the detailed guides: [Groups](GROUPS.md) · [Status](STATUS.md) · [Utilities](UTILITIES.md) · [Games](GAMES.md) · [Moderation](MODERATION.md) · [AI](AI.md) · [Sessions](SESSIONS.md).

## ⚙️ Configuration

| Variable | Purpose |
| --- | --- |
| `OWNER_NUMBER` | Your WhatsApp number in international format |
| `PREFIX` | Command prefix; defaults to `.` |
| `SESSION_ID` | Optional Base64-encoded Baileys credentials for session restore; keep private |
| `OPENAI_API_KEY` | Optional API key for a compatible AI provider |
| `OPENAI_API_URL` | Optional compatible API endpoint |
| `OPENAI_MODEL` | Optional model name |
| `DOWNLOADER_API_URL` | Optional external downloader endpoint |

See [.env.example](.env.example). This starter does not automatically load a local `.env` file; configure variables in your shell or hosting dashboard.

**Owner privacy:** Set your own owner number in your private hosting configuration. Do not publish personal owner numbers or group IDs in this README.

## 📁 Project guide

- `index.js` — WhatsApp connection and event handling
- `src/config.js` — bot configuration and branding
- `src/handlers.js` — command routing
- `src/menu.js` — WhatsApp menu text
- `commands/` — group, status and utility commands
- `lib/` — group settings, status helpers and reminders
- `*.md` — feature and deployment guides

## ⚠️ Known limitations

- Pairing and live WhatsApp connectivity have not been verified in this repository.
- A hosted pairing-code website is not included.
- Multi-session management and SESSION_ID import are not implemented as a complete platform.
- Advanced AI, media downloaders and expanded moderation features are not implemented in this starter.
- The current source configuration still controls the runtime bot name; this README refresh changes repository presentation only.
- The deployment draft needs adjustment before it is suitable for a web-service deployment.

## 🤝 Community

Follow the [FOREX WEAVER WhatsApp channel](https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p) for project updates.

---

<p align="center"><sub>FOREX WEAVER 📊📈 · Built with Node.js and Baileys · Use responsibly and only with accounts and groups you are authorized to manage.</sub></p>
