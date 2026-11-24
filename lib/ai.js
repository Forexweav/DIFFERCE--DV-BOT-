const config = require('../src/config');

const apiUrl = process.env.OPENAI_API_URL || 'https://api.openai.com/v1';
const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const apiKey = process.env.OPENAI_API_KEY;

function tokenLimitField() {
  return /groq\.com/i.test(apiUrl) ? 'max_completion_tokens' : 'max_tokens';
}

async function request(endpoint, payload) {
  if (!apiKey) throw new Error('Set OPENAI_API_KEY in your hosting environment to use AI commands.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(apiUrl + endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
    if (!response.ok) {
      const detail = data.error?.message || data.message || text.slice(0, 300) || 'Unknown provider error.';
      throw new Error('AI provider error ' + response.status + ': ' + detail);
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The AI provider did not respond within 30 seconds.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function complete(messages) {
  const data = await request('/chat/completions', {
    model,
    messages,
    [tokenLimitField()]: 1000
  });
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
  const data = await request('/images/generations', {
    model: 'dall-e-3',
    prompt,
    n: 1,
    size: '1024x1024'
  });
  return data.data?.[0]?.url;
}

module.exports = { chat, image, complete, configured: Boolean(apiKey) };
