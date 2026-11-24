# DIFASI BOT Media Downloads

DIFASI BOT downloads media through an external, self-hosted or hosted downloader API.

## Commands

- `.download <media URL>` — Download a supported video.
- `.ytmp3 <YouTube URL>` or `.song <YouTube URL>` — Download YouTube audio as MP3.
- `.ytmp4 <YouTube URL>` or `.ytvideo <YouTube URL>` — Download a YouTube video.
- `.tiktok <TikTok URL>` — Download a TikTok video.

## Environment setting

Set the downloader endpoint in your hosting dashboard:

```env
DOWNLOADER_API_URL=https://your-downloader-api.example.com/
```

The endpoint must accept a JSON POST request containing a `url` field and return JSON with a direct media `url`.

Do not commit private API keys or downloader credentials to the repository.
