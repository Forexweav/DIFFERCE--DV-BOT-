'use strict';

const carousel = require('../lib/carousel');

module.exports = register => {
  register(
    ['carouseltest'],
    'General',
    true,
    'Test a real WhatsApp carousel message',
    async ctx => {
      await carousel.sendCarousel(ctx.sock, ctx.chat, ctx.message, {
        title: '*DIFASI Carousel Test*\nSwipe left or right to view the cards.',
        footer: 'Carousel test',
        cards: [
          {
            title: 'Card 1',
            description: 'This is the first test card.\nSwipe left to see the next card.',
            image: 'https://picsum.photos/600/400',
            footer: 'Test card 1',
            buttons: [
              {
                label: 'Open link',
                action: 'https://github.com/Forexweav/DIFFERCE--DV-BOT-'
              }
            ]
          },
          {
            title: 'Card 2',
            description: 'This is the second test card.\nSwipe right to return to card 1.',
            image: 'https://picsum.photos/601/400',
            footer: 'Test card 2',
            buttons: [
              {
                label: 'Say hello',
                id: 'carousel_hello'
              }
            ]
          }
        ]
      });
    }
  );
};
