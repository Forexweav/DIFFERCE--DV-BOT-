const apiUrl = process.env.DOWNLOADER_API_URL;

async function request(url, options) {
  if (!apiUrl) throw new Error('Set DOWNLOADER_API_URL in your hosting environment to use download commands.');
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url, ...options })
  });
  const data = await response.json();
  if (!response.ok || data.status === 'error') {
    throw new Error(data.error?.code || 'The downloader service could not process this link.');
  }
  if (!data.url) throw new Error('No downloadable media link was returned.');
  return data.url;
}

function audio(url) {
  return request(url, { audioFormat: 'mp3', downloadMode: 'audio' });
}

function video(url) {
  return request(url, { videoQuality: '720', downloadMode: 'auto' });
}

module.exports = { audio, video, configured: Boolean(apiUrl) };
