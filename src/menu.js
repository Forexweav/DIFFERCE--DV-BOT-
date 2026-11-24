const config = require('./config');

module.exports = function menuText() {
  return `
╭───────────────╮
   *${config.botName}*
╰───────────────╯

*Commands:*
${config.prefix}menu - Show this menu
${config.prefix}ping - Check bot response
${config.prefix}alive - Check bot status
${config.prefix}owner - Owner information
${config.prefix}setprefix - Change command prefix (owner only)

*Owner:*
${config.ownerNumber}

*Follow ${config.channelName}:*
${config.channelLink}
`;
};
