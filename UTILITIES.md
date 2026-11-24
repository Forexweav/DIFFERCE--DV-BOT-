# Utilities

DIFASI BOT🤖 includes lightweight utilities. QR codes are generated locally; the link shortener uses the public is.gd service.

## Calculator

```text
.calc 12 * (8 + 4)
.calc 100 / 4
.calc 2 ^ 10
```

Supported operators: `+`, `-`, `*`, `/`, `%`, `^`, and brackets.

## QR code

```text
.qr Hello DIFASI
.qr https://example.com
```

## Link shortener

```text
.shorturl https://example.com/very-long-link
```

Availability of the public is.gd service is not guaranteed.

## Time

```text
.time
.time Africa/Kampala
.time Europe/London
```

## Base64

```text
.base64 encode Hello
.base64 decode SGVsbG8=
```

## Reminders

```text
.remind 10m Drink water
.remind 2h Join the meeting
.reminders
.delreminder <id>
```

Time units: `s`, `m`, `h`, and `d`. Reminders are saved in `database/reminders.json`, restored after restart if still due, and can be set up to 30 days ahead.
