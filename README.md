<p align="center">
  <img src="assets/file_0000000030e08208beab14efc5034bfe.gif" alt="Forex Weaver WhatsApp bot banner" width="100%">
</p>

<h1 align="center">𝐅❼ℜᴇˣ ᵂᴇᴬｖᴱᖇ📊📈</h1>
<p align="center"><strong>WhatsApp Multi-Device Bot • Group Management • Status Tools • Utilities</strong></p>
<p align="center">A community-driven WhatsApp automation project built with Node.js and Baileys.</p>

<p align="center">
  <a href="https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p"><img alt="WhatsApp Channel" src="https://img.shields.io/badge/WHATSAPP-FOLLOW%20CHANNEL-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
  <a href="https://github.com/Forexweav/DIFFERCE--DV-BOT-"><img alt="GitHub Repository" src="https://img.shields.io/badge/GITHUB-SOURCE%20CODE-181717?style=for-the-badge&logo=github&logoColor=white"></a>
</p>

<p align="center">
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white">
  <img alt="Baileys 6.7" src="https://img.shields.io/badge/Baileys-6.7.x-25D366?style=flat-square">
  <img alt="WhatsApp Multi Device" src="https://img.shields.io/badge/WhatsApp-Multi--Device-25D366?style=flat-square&logo=whatsapp&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-CommonJS-F7DF1E?style=flat-square&logo=javascript&logoColor=111">
</p>

---

## 🌟 ABOUT FOREX WEAVER

**Forex Weaver** is a WhatsApp automation project focused on practical group administration, status utilities, and everyday helper commands. The project is built on **Node.js** and the **Baileys** WhatsApp Web library.

> **PROJECT STATUS**
>
> This repository is an evolving starter implementation. The feature list below describes functionality currently represented in this source tree; it does not claim that every feature of other bots is included or that every command has been live-tested on WhatsApp.

## 🧩 FEATURE DIRECTORY

The feature map below is grouped in the same compact **Category | Features** style as the reference README. It lists commands and behavior found in this repository's current source.

| Category | Features |
|:--|:--|
| 👑 **OWNER TOOLS** | View bot settings, change command prefix, change bot mode, manage sudo users |
| ⚙️ **BOT SETTINGS** | Public / Private / Inbox / Groups modes, persistent prefix and settings |
| 🛡️ **GROUP SECURITY** | Anti-link, banned-word filter, warning counter, automatic removal after 3 warnings |
| 👥 **GROUP MANAGEMENT** | Welcome / Goodbye messages, custom greeting text, Kick, Promote, Demote, Add, Tagall, Hidetag, Group Info, Polls |
| 🗑️ **MESSAGE MODERATION** | Delete replied messages, lock / unlock group chat, update group name and description |
| 👁️ **STATUS TOOLS** | Auto-view status, auto-react to status, set reaction emoji, status settings |
| 🤖 **AI COMMANDS** | Ask AI, AI image generation, automatic chatbot, chatbot scope and conversation reset |
| 🎮 **GAMES** | Rock-Paper-Scissors, Coin Flip |
| 💰 **ECONOMY** | Balance, Daily Reward, Work, Gamble, Leaderboard |
| 🎨 **STICKER TOOLS** | Create a sticker from a replied image or video |
| 🧰 **UTILITIES** | Calculator, QR Code Generator, URL Shortener, Timezone Clock, Base64 Encoder / Decoder, Reminders |
| ⬇️ **DOWNLOADERS** | Supported media download, YouTube audio (MP3), YouTube video, TikTok video |

## 🚀 QUICK START

### Requirements
- Node.js 18 or newer
- npm
- A WhatsApp account you are authorized to link

### Installation

```bash
git clone https://github.com/Forexweav/DIFFERCE--DV-BOT-.git
cd DIFFERCE--DV-BOT-
npm install
```

Configure your environment:

```bash
export OWNER_NUMBER=YOUR_INTERNATIONAL_NUMBER
export PREFIX=.
npm start
```

Then follow the terminal QR/pairing flow and link the device through **WhatsApp → Linked devices**.

> Keep your WhatsApp authentication folder private and persistent. Never commit session files, access tokens, API keys, or private phone numbers.

## ⌨️ COMMAND QUICK REFERENCE

| Category | Commands |
|:--|:--|
| **Owner / Core** | `.menu`, `.help`, `.ping`, `.alive`, `.owner` |
| **Bot Settings** | `.settings`, `.setprefix <prefix>`, `.setmode <mode>`, `.public`, `.private`, `.inbox`, `.groups`, `.sudolist`, `.addsudo <number>`, `.delsudo <number>` |
| **Group Management** | `.welcome on/off`, `.goodbye on/off`, `.setwelcome <text>`, `.setgoodbye <text>`, `.groupinfo`, `.tagall [message]`, `.hidetag [message]`, `.add <number>`, `.kick @user`, `.promote @user`, `.demote @user`, `.poll Question | Option 1 | Option 2` |
| **Group Security** | `.antilink on/off`, `.antiword add/remove/list <word>`, `.warn @user`, `.warnings @user`, `.resetwarn @user`, `.purge`, `.lock`, `.unlock`, `.setdesc <text>`, `.setname <name>` |
| **Status** | `.autoview on/off`, `.autoreact on/off`, `.setautoreact <emoji>`, `.antidelete on/off`, `.statussettings` |
| **AI** | `.ai <question>`, `.imagine <description>`, `.chatbot on/off/status`, `.chatbot scope private/groups/both`, `.chatbot reset` |
| **Games & Economy** | `.rock`, `.paper`, `.scissors`, `.coinflip heads/tails`, `.balance`, `.daily`, `.work`, `.gamble <amount>`, `.leaderboard` |
| **Stickers** | `.sticker` (reply to an image or short video) |
| **Downloads** | `.download <URL>`, `.ytmp3 <URL>`, `.ytmp4 <URL>`, `.song <URL>`, `.ytvideo <URL>`, `.tiktok <URL>` |
| **Utilities** | `.calc <expression>`, `.qr <text>`, `.shorturl <URL>`, `.time [timezone]`, `.base64 encode/decode <text>`, `.remind <time> <text>`, `.reminders`, `.delreminder <id>` |

More documentation: [Core](CORE.md) · [Groups](GROUPS.md) · [Moderation](MODERATION.md) · [Status](STATUS.md) · [AI](AI.md) · [Games & Economy](GAMES.md) · [Downloads](DOWNLOADS.md) · [Stickers](STICKERS.md) · [Utilities](UTILITIES.md) · [Sessions](SESSIONS.md).

## ⚙️ CONFIGURATION

| Variable | Purpose |
|:--|:--|
| `OWNER_NUMBER` | Your WhatsApp number in international format |
| `PREFIX` | Command prefix; defaults to `.` |
| `SESSION_ID` | Optional Base64-encoded Baileys credentials for session restore; keep private |
| `OPENAI_API_KEY` | Optional API key for a compatible AI provider |
| `OPENAI_API_URL` | Optional compatible AI endpoint |
| `OPENAI_MODEL` | Optional model name |
| `DOWNLOADER_API_URL` | Optional external downloader endpoint |

See [\.env.example](.env.example). This starter does not automatically load a local `.env` file; configure variables in your shell or hosting dashboard.

## 📚 PROJECT GUIDE

| File / Folder | Description |
|:--|:--|
| `index.js` | WhatsApp connection and event handling |
| `src/config.js` | Bot configuration and branding |
| `src/handlers.js` | Command routing |
| `src/menu.js` | WhatsApp menu text |
| `commands/` | Group, status and utility commands |
| `lib/` | Group settings, status helpers and reminders |
| `*.md` | Feature and deployment guides |

## ⚠️ IMPORTANT NOTES

- A published online pairing website is not included in this repository.
- Pairing and live WhatsApp connectivity must be tested in the intended hosting environment.
- Multi-session management is not yet implemented as a complete platform.
- Advanced AI, media downloaders, and several expanded moderation features are not implemented in this starter.
- The current `render.yaml` is a legacy draft. The app does not currently expose an HTTP listener; use a suitable long-running worker/container and persistent storage rather than deploying it as a web service without adapting the configuration.
- Private-chat themes and another person's device settings cannot be forcibly changed by a WhatsApp bot.

## ⚖️ LEGAL & DISCLAIMER

This project is provided for educational and personal use. You are responsible for how you configure and use it.

- Use only WhatsApp accounts, groups, and data you are authorized to manage.
- Do not use the bot for spam, harassment, impersonation, or privacy violations.
- Respect WhatsApp's Terms of Service and applicable laws.
- The maintainers are not responsible for account restrictions, data loss, or misuse.
- Never publish authentication credentials, session files, API keys, private phone numbers, or group identifiers.

## 👨‍💻 DEVELOPER & COMMUNITY

<p align="center">
  <strong>FOREX WEAVER</strong><br>
  Project updates and community announcements
</p>

<p align="center">
  <a href="https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p"><img alt="Join the Forex Weaver WhatsApp channel" src="https://img.shields.io/badge/WHATSAPP%20CHANNEL-JOIN%20HERE-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
  <a href="https://github.com/Forexweav/DIFFERCE--DV-BOT-"><img alt="View source on GitHub" src="https://img.shields.io/badge/GITHUB-VIEW%20SOURCE-181717?style=for-the-badge&logo=github"></a>
</p>

---

<p align="center">
  <strong>𝐅❼ℜᴇˣ ᵂᴇᴬｖᴱᖇ📊📈</strong><br>
  <sub>Built with Node.js and Baileys · Stay connected · Use responsibly</sub>
</p>
