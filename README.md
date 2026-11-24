# DIFASI BOT🤖

A readable WhatsApp bot starter with owner controls, group tools, status automation, utilities, and a configurable command prefix.

[WhatsApp channel](https://whatsapp.com/channel/0029VbEOZZ72phHKXvatyI1p) · [Repository](https://github.com/Forexweav/DIFFERCE--DV-BOT-)

## Owner and community

- Owner: +256759274861
- Channel: 𝐅❼ℜᴇˣ ᵂᴇᴬｖᴱᖇ📊📈
- Default prefix: `.`

## Available commands

| Command | Purpose |
| --- | --- |
| `.menu` | Display the menu |
| `.ping` | Check response |
| `.alive` | Show status |
| `.owner` | Show owner and channel |
| `.setprefix !` | Owner-only prefix change |
| `.welcome on/off` | Enable or disable welcome messages |
| `.goodbye on/off` | Enable or disable goodbye messages |
| `.setwelcome <text>` | Set the welcome message |
| `.setgoodbye <text>` | Set the goodbye message |
| `.groupinfo` | Show group information |
| `.tagall [message]` | Mention every member |
| `.hidetag [message]` | Send a message with hidden mentions |
| `.kick @user` | Remove a member |
| `.promote @user` | Promote a member |
| `.demote @user` | Demote a member |
| `.add 256XXXXXXXXX` | Add a member by number |
| `.poll Question | Option 1 | Option 2` | Create a poll |
| `.autoview on/off` | Automatically view statuses |
| `.autoreact on/off` | Automatically react to statuses |
| `.setautoreact <emoji>` | Set the automatic reaction emoji |
| `.antidelete on/off` | Enable or disable deleted-message recovery |
| `.statussettings` | Show status tool settings |
| `.calc <expression>` | Calculate an expression |
| `.qr <text>` | Create a QR code |
| `.shorturl <link>` | Shorten a link |
| `.time [timezone]` | Show the current time |
| `.base64 encode/decode <text>` | Convert Base64 text |
| `.remind <time> <text>` | Set a reminder |
| `.reminders` | List your reminders |
| `.delreminder <id>` | Delete a reminder |

See `GROUPS.md`, `STATUS.md`, and `UTILITIES.md` for details.

## Quick start

```sh
git clone https://github.com/Forexweav/DIFFERCE--DV-BOT-.git
cd DIFFERCE--DV-BOT-
npm install
export OWNER_NUMBER=256759274861
export PREFIX=.
npm start
```

The starter displays a terminal QR code and attempts phone-number pairing using OWNER_NUMBER. Use WhatsApp Linked Devices to connect. Keep pairing codes and session files private. Pairing has not been live-tested for this project.

## Environment configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| OWNER_NUMBER | 256759274861 | Owner authorization and pairing number |
| PREFIX | . | Initial command prefix |

Set variables in the hosting dashboard or export them in your shell. `.env.example` is a reference; automatic `.env` loading is not implemented.

## Repository layout

```text
index.js              Connection and event handling
src/config.js         Branding and environment configuration
src/handlers.js       Command routing and event handling
src/menu.js           WhatsApp menu
lib/groups.js         Group settings and permission helpers
lib/status.js         Status automation and anti-delete helpers
lib/reminders.js      Reminder storage and scheduling
commands/group.js     Group command implementations
commands/status.js    Status command implementations
commands/utilities.js Utility command implementations
GROUPS.md             Group feature guide
STATUS.md             Status and anti-delete guide
UTILITIES.md          Utility feature guide
.env.example          Configuration reference
Dockerfile            Container build
Procfile              Worker process command
render.yaml           Legacy deployment draft; see hosting warning
```

## Hosting and persistence

Run as a long-lived Node worker or container. Preserve `/app/auth_info_baileys` when using Docker, or `auth_info_baileys` in the working directory otherwise. Losing this directory requires linking WhatsApp again. Session files must never be committed.

**Render warning:** the existing render.yaml declares a web service, but the starter has no HTTP listener. Do not treat that deployment draft as ready. A worker or a corrected web-service configuration and persistent session storage are still needed. Hosting may involve charges.

## Development status

This is a starter, not a completed multi-session platform. Advanced moderation, AI, downloaders, online pairing sites, SESSION_ID import, and multi-session management are not implemented. Documentation does not imply those features exist. Dependency installation, live WhatsApp pairing, and deployment have not been verified.

The repository name is unchanged. The previously uploaded Vanguard archive is not used by this starter.

## Responsible use

Use only with accounts and chats you are authorized to manage. Do not use for spam, harassment, or privacy violations. WhatsApp automation can carry account restrictions; no availability or account-safety guarantee is provided.
