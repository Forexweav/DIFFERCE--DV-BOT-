const config = require('../src/config');

const apiUrl = process.env.OPENAI_API_URL || 'https://api.openai.com/v1';
const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const apiKey = process.env.OPENAI_API_KEY;

async function complete(messages) {
  if (!apiKey) throw new Error('Set OPENAI_API_KEY in your hosting environment to use AI commands.');
  const response = await fetch(apiUrl + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + apiKey
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 1000
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'AI request failed.');
  return data.choices?.[0]?.message?.content?.trim() || 'No AI response was returned.';
}

async function chat(prompt, history = []) {
  return complete([
    { role: 'system', content: 'You are DIFASI BOT, a helpful WhatsApp assistant.' },
    ...history,
    { role: 'user', content: prompt }
  ]);
}

async function image(prompt) {
  if (!apiKey) throw new Error('Set OPENAI_API_KEY in your hosting environment to use AI commands.');
  const response = await fetch(apiUrl + '/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + apiKey
    },
    body: JSON.stringify({
      model: 'dall-e-3',
      prompt,
      n: 1,
      size: '1024x1024'
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Image generation failed.');
  return data.data?.[0]?.url;
}

module.exports = { chat, image, complete, configured: Boolean(apiKey) };
