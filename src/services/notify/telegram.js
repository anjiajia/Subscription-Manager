function escapeMarkdownV2(text = '') {
  return String(text).replace(/([_\*\[\]\(\)~`>#+\-=|{}.!\\])/g, '\\$1');
}

function maskChatId(chatId) {
  const chatStr = String(chatId);
  if (chatStr.length <= 4) return '***';
  return chatStr.substring(0, 2) + '***' + chatStr.substring(chatStr.length - 2);
}

async function sendTelegramNotification(message, config) {
  try {
    if (!config.TG_BOT_TOKEN || !config.TG_CHAT_ID) {
      return false;
    }

    const url = 'https://api.telegram.org/bot' + config.TG_BOT_TOKEN + '/sendMessage';
    const escapedMessage = escapeMarkdownV2(message);

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: config.TG_CHAT_ID,
        text: escapedMessage,
        parse_mode: 'MarkdownV2'
      })
    });

    const result = await response.json();

    if (!result.ok && result.description && result.description.includes('parse entities')) {
      const fallbackResponse = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: config.TG_CHAT_ID,
          text: String(message)
        })
      });
      return fallbackResponse.ok;
    }

    return result.ok;
  } catch (error) {
    console.error('[Telegram] 发送通知失败');
    return false;
  }
}

export { sendTelegramNotification, escapeMarkdownV2 };
