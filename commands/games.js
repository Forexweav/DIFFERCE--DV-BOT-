const economy = require('../lib/economy');

module.exports = register => {
  register(['balance', 'bal'], 'Games', false, 'Check your coin balance', async ctx => {
    await ctx.reply('Your balance: ' + economy.balance(ctx.sender) + ' coins.');
  });

  register(['daily'], 'Games', false, 'Claim your daily coins', async ctx => {
    const result = economy.claimDaily(ctx.sender);
    if (!result.ok) return ctx.reply('Come back in ' + result.wait + ' hour(s).');
    await ctx.reply('Daily reward claimed: +' + result.reward + ' coins.\nBalance: ' + economy.balance(ctx.sender) + ' coins.');
  });

  register(['work'], 'Games', false, 'Earn coins by working', async ctx => {
    const result = economy.work(ctx.sender);
    if (!result.ok) return ctx.reply('Rest for ' + result.wait + ' minute(s) before working again.');
    await ctx.reply('You worked and earned +' + result.reward + ' coins.\nBalance: ' + economy.balance(ctx.sender) + ' coins.');
  });

  register(['gamble'], 'Games', false, 'Gamble coins: .gamble <amount>', async ctx => {
    const amount = Number(ctx.args[0]);
    if (!Number.isInteger(amount) || amount <= 0) return ctx.reply('Use a positive whole-number amount.');
    const current = economy.balance(ctx.sender);
    if (amount > current) return ctx.reply('You only have ' + current + ' coins.');
    const win = Math.random() < 0.5;
    const newBalance = economy.change(ctx.sender, win ? amount : -amount);
    await ctx.reply((win ? 'You won ' : 'You lost ') + amount + ' coins.\nBalance: ' + newBalance + ' coins.');
  });

  for (const choice of ['rock', 'paper', 'scissors']) {
    register([choice], 'Games', false, 'Play rock-paper-scissors', async ctx => {
      const options = ['rock', 'paper', 'scissors'];
      const bot = options[Math.floor(Math.random() * options.length)];
      const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      const result = bot === choice ? 'Draw' : beats[choice] === bot ? 'You win' : 'I win';
      await ctx.reply('You: ' + choice + '\nDIFASI BOT: ' + bot + '\nResult: ' + result);
    });
  }

  register(['coinflip'], 'Games', false, 'Flip a coin: .coinflip <heads|tails>', async ctx => {
    const guess = (ctx.args[0] || '').toLowerCase();
    if (!['heads', 'tails'].includes(guess)) return ctx.reply('Choose heads or tails.');
    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    await ctx.reply('The coin landed on *' + result + '*.\n' + (result === guess ? 'You guessed right!' : 'You guessed wrong.'));
  });

  register(['leaderboard', 'lb'], 'Games', false, 'View the top 10 coin balances', async ctx => {
    const rows = economy.leaderboard();
    if (!rows.length) return ctx.reply('No economy data yet.');
    const text = rows.map((row, index) => (index + 1) + '. ' + row.id + ' — ' + row.balance + ' coins').join('\n');
    await ctx.reply('*DIFASI BOT Economy Leaderboard*\n\n' + text);
  });
};
