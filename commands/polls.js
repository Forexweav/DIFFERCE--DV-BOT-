const polls = require('../lib/polls');
const settings = require('../lib/settings');

function pickPoll(id, label) {
  if (id !== undefined && id !== '') {
    const poll = polls.get(String(id).replace(/^#/, ''));
    if (!poll) throw new Error('No poll with ID ' + id + '. Use ' + settings.get().prefix + 'activepoll to see IDs.');
    return poll;
  }
  const open = polls.active();
  if (open.length === 1) return open[0];
  if (open.length > 1) throw new Error('Several polls are active. Add the ID, for example: ' + settings.get().prefix + label + ' ' + open[open.length - 1].id);
  const everything = polls.all();
  if (!everything.length) throw new Error('There are no polls yet.');
  return everything[everything.length - 1];
}

module.exports = function registerPollCommands(register) {
  register(['statuspoll'], 'Polls', true, 'Publish a poll on your WhatsApp Status', async ctx => {
    const p = settings.get().prefix;
    const plain = text => ctx.reply(text, { plain: true });
    const raw = ctx.args.join(' ').trim();
    if (!raw) {
      return plain([
        '*Status Poll*',
        'Posts a text status; viewers vote by replying to it with A, B, C or D. This is reply-based voting, not a native tappable poll.',
        '',
        p + 'statuspoll Question | Option 1 | Option 2 | Option 3',
        '',
        'Optional fields (after the options):',
        'desc: short description',
        'time: 5m to 24h (default 24h)',
        'close: message posted when the poll closes',
        'audience: seen (default) or groups',
        'confirm: on or off (reply to voters)',
        '',
        'Example:',
        p + 'statuspoll What will BTC do next? | PUMP 🚀 | DUMP 📉 | SIDEWAYS ➡️ | time: 12h | desc: Quick market poll | close: Thanks for voting!'
      ].join('\n'));
    }
    const { poll, audience } = await polls.createPoll(ctx.sock, raw);
    await plain([
      '✅ Poll #' + poll.id + ' posted to your Status.',
      'Question: ' + poll.question,
      'Options: ' + poll.options.map(option => option.key + ' ' + option.label).join(', '),
      'Closes in: ' + polls.durationText(poll.closesAt - Date.now()),
      'Sent to ' + audience + ' known contacts. Only people who have your number saved can see a Status.',
      'Results: ' + p + 'pollresults ' + poll.id
    ].join('\n'));
  });

  register(['pollresults'], 'Polls', true, 'Show poll results', async ctx => {
    await ctx.reply(polls.results(pickPoll(ctx.args[0], 'pollresults')), { plain: true });
  });

  register(['endpoll'], 'Polls', true, 'Close an active poll', async ctx => {
    const poll = pickPoll(ctx.args[0], 'endpoll');
    if (polls.isClosed(poll)) throw new Error('Poll #' + poll.id + ' is already closed.');
    await polls.closePoll(ctx.sock, poll, 'ended');
    await ctx.reply('Poll #' + poll.id + ' closed.\n\n' + polls.results(poll), { plain: true });
  });

  register(['activepoll'], 'Polls', true, 'List active polls', async ctx => {
    const open = polls.active();
    if (!open.length) return ctx.reply('No active polls. Closed polls: ' + (polls.all().length) + '. Create one with ' + settings.get().prefix + 'statuspoll.', { plain: true });
    await ctx.reply(open.map(poll => {
      const votes = Object.keys(poll.votes).length;
      return '#' + poll.id + ' — ' + poll.question + '\n' + votes + (votes === 1 ? ' vote' : ' votes') + ', closes in ' + polls.durationText(poll.closesAt - Date.now());
    }).join('\n\n'), { plain: true });
  });

  register(['deletepoll'], 'Polls', true, 'Delete a poll and its votes', async ctx => {
    if (!ctx.args[0]) throw new Error('Provide a poll ID, for example: ' + settings.get().prefix + 'deletepoll 3');
    const poll = pickPoll(ctx.args[0], 'deletepoll');
    const removed = await polls.deletePoll(ctx.sock, poll);
    await ctx.reply('Poll #' + poll.id + ' and its votes were deleted.' + (removed ? ' A request to remove the Status was sent.' : ' The Status itself may still be visible; delete it in WhatsApp if needed.'), { plain: true });
  });
};
