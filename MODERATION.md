# DIFASI BOT Advanced Moderation

## Automatic protection

- `.antilink on` deletes messages containing links.
- `.antiword add <word>` adds a banned word.
- `.antiword remove <word>` removes a banned word.
- `.antiword list` shows banned words.
- A member receives a warning for a banned word.
- After 3 warnings, DIFASI BOT removes the member if it has admin permissions.

## Warning commands

- `.warn @user [reason]`
- `.warnings @user`
- `.resetwarn @user`

## Message management

- `.purge` — Reply to a message to delete it.
- `.lock` — Allow only admins to send messages.
- `.unlock` — Allow all members to send messages.
- `.setdesc <text>` — Change the group description.
- `.setname <text>` — Change the group name.

## Requirements

DIFASI BOT must be a group admin for message deletion, locking, unlocking, and member removal.
