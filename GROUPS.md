# Group features

DIFASI BOT🤖 includes original group management tools. These commands work only in WhatsApp groups.

## Welcome and goodbye

```text
.welcome on
.welcome off
.setwelcome Welcome @user to {group}! You are member {count}.
.goodbye on
.goodbye off
.setgoodbye Goodbye @user. {group} will miss you.
```

Placeholders:

- `@user` — mentions the joining or leaving member
- `{group}` — group name
- `{count}` — current member count

Welcome and goodbye settings are stored per group in `database/groups.json`.

## Group tools

```text
.groupinfo
.tagall [message]
.hidetag [message]
.poll Question | Option 1 | Option 2
```

`.tagall` and `.hidetag` require group-admin permission.

## Moderation

```text
.kick @user
.promote @user
.demote @user
.add 256XXXXXXXXX
```

These commands require both the sender and DIFASI BOT to be group admins. WhatsApp may still reject an action because of its own group permissions.
