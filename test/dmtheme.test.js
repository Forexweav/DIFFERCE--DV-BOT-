'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const registerDmTheme = require('../commands/dmtheme');

function getHandler() {
  let handler;
  registerDmTheme((names, category, adminOnly, description, run) => {
    handler = run;
  });
  return handler;
}

test('DM theme explains that private-chat themes are personal', async () => {
  const handler = getHandler();
  let response = '';
  await handler({
    isGroup: false,
    reply: async message => { response = message; }
  });
  assert.match(response, /personal to each account/);
  assert.match(response, /cannot change another person/);
});

test('DM theme directs group chats to gctheme', async () => {
  const handler = getHandler();
  await assert.rejects(
    () => handler({ isGroup: true, reply: async () => {} }),
    /Use \.gctheme in groups/
  );
});
