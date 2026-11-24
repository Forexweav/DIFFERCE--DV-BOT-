const config = require('../src/config');
const settings = require('./settings');
function number(jid) {
  const value = String(jid || '');
  if (value.includes('@') && !value.endsWith('@s.whatsapp.net')) return '';
  return value.split('@')[0].split(':')[0].replace(/\D/g, '');
}
function permissions(sender) {
  const id = number(sender);
  const owner = Boolean(id) && id === number(config.ownerNumber);
  return { owner, privileged: owner || (Boolean(id) && settings.get().sudo.includes(id)) };
}
function allowed(mode, group, privileged) {
  return privileged || mode === 'public' || (mode === 'inbox' && !group) || (mode === 'groups' && group);
}
module.exports = { number, permissions, allowed };
