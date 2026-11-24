# Status tools and anti-delete

DIFASI BOT🤖 can view and react to WhatsApp statuses, and can retain recently seen messages for anti-delete recovery.

## Status commands

```text
.autoview on
.autoview off
.autoreact on
.autoreact off
.setautoreact ❤️
.statussettings
```

- `.autoview on` marks incoming statuses as viewed.
- `.autoreact on` reacts to incoming statuses.
- `.setautoreact ❤️` changes the automatic reaction emoji.
- `.statussettings` shows the current configuration.

## Anti-delete

```text
.antidelete on
.antidelete off
```

When anti-delete is enabled, DIFASI BOT keeps a short in-memory history of recently seen messages. If WhatsApp reports that one was deleted, the bot sends a notice and the cached message to the owner.

Anti-delete cannot recover a message that was never received by the bot, and it may not work for every deletion type. It is intended only for chats you are authorized to monitor.

## Storage

Status settings are saved in `database/status.json`. Cached deleted messages are kept only in memory and disappear when the bot restarts.
