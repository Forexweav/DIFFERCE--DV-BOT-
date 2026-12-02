'use strict';

const LEFT_BORDER = '『';
const RIGHT_BORDER = '』';
const TOP_BORDER = '╔══════════════════════════════════════╗';
const BOTTOM_BORDER = '╚══════════════════════════════════════╝';
const MAX_CONTENT_WIDTH = 38;
const MAX_MESSAGE_LENGTH = 4000;

function displayWidth(value) {
  return Array.from(String(value || '')).reduce((width, character) => {
    const code = character.codePointAt(0);
    return width + ((code >= 0x1100 && (
      code <= 0x115f ||
      code === 0x2329 || code === 0x232a ||
      (code >= 0x2e80 && code <= 0xa4cf && code !== 0x303f) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6) ||
      (code >= 0x1f300 && code <= 0x1f64f) ||
      (code >= 0x1f900 && code <= 0x1f9ff) ||
      (code >= 0x1fa70 && code <= 0x1faff)
    )) ? 2 : 1);
  }, 0);
}

function wrapLine(line, width) {
  if (displayWidth(line) <= width) return [line];
  const words = String(line).split(/(\s+)/);
  const output = [];
  let current = '';
  for (const part of words) {
    if (displayWidth(part) > width) {
      if (current) {
        output.push(current);
        current = '';
      }
      let chunk = '';
      for (const character of Array.from(part)) {
        if (displayWidth(chunk + character) > width) {
          output.push(chunk);
          chunk = character;
        } else {
          chunk += character;
        }
      }
      current = chunk;
      continue;
    }
    if (displayWidth((current + part).trimEnd()) > width) {
      output.push(current.trimEnd());
      current = part.trimStart();
    } else {
      current += part;
    }
  }
  if (current.trim()) output.push(current.trimEnd());
  return output.length ? output : [''];
}

function normalizeText(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

function padLine(line, width) {
  const padding = Math.max(0, width - displayWidth(line));
  const left = Math.floor(padding / 2);
  const right = padding - left;
  return LEFT_BORDER + ' '.repeat(left) + line + ' '.repeat(right) + RIGHT_BORDER;
}

function quote(senderName, messageText) {
  const name = normalizeText(senderName).trim() || 'Unknown';
  const text = normalizeText(messageText).trim();

  if (!text) throw new Error('Decorated quote needs a message.');

  const contentLines = ['*' + name + '*', ''];
  for (const line of text.split('\n')) {
    contentLines.push(...wrapLine(line, MAX_CONTENT_WIDTH));
  }

  const width = Math.max(MAX_CONTENT_WIDTH, ...contentLines.map(displayWidth));
  const output = [TOP_BORDER, ...contentLines.map(line => padLine(line, width)), BOTTOM_BORDER].join('\n');

  if (output.length > MAX_MESSAGE_LENGTH) {
    throw new Error('Decorated message is too long to send.');
  }

  return output;
}

module.exports = {
  quote,
  LEFT_BORDER,
  RIGHT_BORDER,
  TOP_BORDER,
  BOTTOM_BORDER,
  MAX_CONTENT_WIDTH,
  MAX_MESSAGE_LENGTH
};
