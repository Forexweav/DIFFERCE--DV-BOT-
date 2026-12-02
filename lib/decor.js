'use strict';

const LEFT_BORDER = '『';
const RIGHT_BORDER = '』';
const TOP_BORDER = '╔══════════════════════════════════════╗';
const BOTTOM_BORDER = '╚══════════════════════════════════════╝';

function cleanText(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

function padLine(line, width) {
  const padding = Math.max(0, width - line.length);
  const left = Math.floor(padding / 2);
  const right = padding - left;
  return LEFT_BORDER + ' '.repeat(left) + line + ' '.repeat(right) + RIGHT_BORDER;
}

function quote(senderName, messageText) {
  const name = cleanText(senderName) || 'Unknown';
  const text = cleanText(messageText);

  if (!text) {
    throw new Error('Decorated quote needs a message.');
  }

  const lines = text.split('\n');
  const contentLines = ['*' + name + '*', ''];

  for (const line of lines) {
    contentLines.push(line || '');
  }

  const width = Math.max(38, ...contentLines.map(line => line.length));

  return [
    TOP_BORDER,
    ...contentLines.map(line => padLine(line, width)),
    BOTTOM_BORDER
  ].join('\n');
}

module.exports = {
  quote,
  LEFT_BORDER,
  RIGHT_BORDER,
  TOP_BORDER,
  BOTTOM_BORDER
};
