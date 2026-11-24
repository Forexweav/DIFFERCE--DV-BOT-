const downloader = require('../lib/downloader');

module.exports = function registerDownloadCommands(register) {
  register(['download', 'dl'], 'Downloads', false, 'Download media from a supported link', async ctx => {
    const url = ctx.args[0];
    if (!url || !/^https?:\/\//i.test(url)) return ctx.reply('Provide a valid media URL.');
    await ctx.reply('Fetching media...');
    const media = await downloader.video(url);
    await ctx.sock.sendMessage(ctx.chat, { video: { url: media }, caption: 'DIFASI BOT download' }, { quoted: ctx.message });
  });

  register(['ytmp3', 'song'], 'Downloads', false, 'Download YouTube audio as MP3', async ctx => {
    const url = ctx.args[0];
    if (!url || !/^https?:\/\//i.test(url)) return ctx.reply('Provide a valid YouTube URL.');
    await ctx.reply('Fetching audio...');
    const audio = await downloader.audio(url);
    await ctx.sock.sendMessage(ctx.chat, { audio: { url: audio }, mimetype: 'audio/mpeg' }, { quoted: ctx.message });
  });

  register(['ytmp4', 'ytvideo'], 'Downloads', false, 'Download a YouTube video', async ctx => {
    const url = ctx.args[0];
    if (!url || !/^https?:\/\//i.test(url)) return ctx.reply('Provide a valid YouTube URL.');
    await ctx.reply('Fetching video...');
    const video = await downloader.video(url);
    await ctx.sock.sendMessage(ctx.chat, { video: { url: video }, caption: 'DIFASI BOT download' }, { quoted: ctx.message });
  });

  register(['tiktok'], 'Downloads', false, 'Download a TikTok video', async ctx => {
    const url = ctx.args[0];
    if (!url || !/^https?:\/\//i.test(url)) return ctx.reply('Provide a valid TikTok URL.');
    await ctx.reply('Fetching TikTok video...');
    const video = await downloader.video(url);
    await ctx.sock.sendMessage(ctx.chat, { video: { url: video }, caption: 'DIFASI BOT TikTok download' }, { quoted: ctx.message });
  });
};
