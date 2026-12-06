'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { targetChatJid } = require('../commands/dmtheme');

test('DM theme defaults to the current private chat', () => {
  assert.equal(targetChatJid(undefined, '256700000000@s.whatsapp.net'), '256700000000@s.whatsapp.net');
});

test('DM theme normalizes an international target number', () => {
  assert.equal(targetChatJid('+256 700-000-001', '256700000000@s.whatsapp.net'), '256700000001@s.whatsapp.net');
});

test('DM theme rejects numbers without a valid international digit length', () => {
  assert.throws(() => targetChatJid('12345', '256700000000@s.whatsapp.net'), /international phone number/);
  assert.throws(() => targetChatJid('abc256700000001', '256700000000@s.whatsapp.net'), /international phone number/);
});
