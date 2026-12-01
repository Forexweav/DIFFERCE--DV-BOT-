'use strict';

const MAX_CARDS = 10;

function normalizeButton(button) {
  if (!button || !button.label) return null;

  if (button.action && /^https?:\/\//i.test(button.action)) {
    return {
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({
        display_text: String(button.label).slice(0, 24),
        url: button.action
      })
    };
  }

  return {
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: String(button.label).slice(0, 24),
      id: String(button.id || button.label).slice(0, 64)
    })
  };
}

function normalizeCard(card) {
  if (!card || !card.title) {
    throw new Error('Each carousel card needs a title.');
  }

  const buttons = (card.buttons || [])
    .map(normalizeButton)
    .filter(Boolean)
    .slice(0, 3);

  const message = {
    header: {
      title: String(card.title).slice(0, 60),
      hasMediaAttachment: Boolean(card.image)
    },
    body: {
      text: String(card.description || '').slice(0, 600) || ' '
    },
    footer: {
      text: String(card.footer || 'DIFASI BOT').slice(0, 60)
    }
  };

  if (card.image) {
    message.header.image = { url: card.image };
  }

  if (buttons.length) {
    message.nativeFlowMessage = {
      buttons,
      messageVersion: 1
    };
  }

  return message;
}

async function sendCarousel(sock, chat, quotedMessage, options) {
  const cards = (options.cards || []).map(normalizeCard);

  if (!cards.length) {
    throw new Error('A carousel needs at least one card.');
  }

  if (cards.length > MAX_CARDS) {
    throw new Error('A carousel supports up to ' + MAX_CARDS + ' cards.');
  }

  const message = {
    interactiveMessage: {
      body: {
        text: String(options.title || 'Swipe to browse').slice(0, 600)
      },
      footer: {
        text: String(options.footer || 'DIFASI BOT').slice(0, 60)
      },
      carouselMessage: {
        cards
      }
    }
  };

  return sock.sendMessage(chat, message, quotedMessage ? { quoted: quotedMessage } : {});
}

module.exports = { sendCarousel, MAX_CARDS };
