# DIFASI BOT core system

## Implemented in this update

- Registry-based command dispatch with categorized menu/help.
- Persistent prefix and bot mode.
- Public, private, inbox, and groups modes.
- Owner-only configuration and sudo-list management.
- Sudo users bypass bot-mode restrictions but cannot change owner settings.
- Command execution errors are caught; transport failures elsewhere remain outside this handler.

Commands: menu, help, ping, alive, owner, settings, setprefix, setmode, public, private, inbox, groups, addsudo, delsudo, sudolist.

Settings are created on the first successful configuration change at database/settings.json, or SETTINGS_FILE if specified. They are ignored by Git and must be placed on persistent storage. Malformed settings stop startup rather than silently reset permissions. This supersedes the README's statement that prefix changes are temporary.

The existing index.js loads this handler, which initializes the persisted prefix before message processing. The owner must send commands from a different account than the linked bot: the starter currently ignores fromMe messages. Authorization accepts phone-number JIDs only; LID-only senders are denied administrative access until identity mapping is implemented.

This update does not add group moderation, AI, downloaders, status recovery, or multi-session support. Installation, live WhatsApp behavior, and deployment have not been tested. Existing Render configuration still needs correction. Keep sessions and settings private.
