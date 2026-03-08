async function sendGotifyNotification(title, content, config) {
  try {
    const serverUrl = (config.GOTIFY_SERVER_URL || '').trim();
    const token = (config.GOTIFY_APP_TOKEN || '').trim();

    if (!serverUrl || !token) {
      return false;
    }

    const url = serverUrl.replace(/\/+$/, '') + '/message';

    const payload = {
      title: title || '通知',
      message: content || '',
      priority: 5
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Gotify-Key': token
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Gotify] 发送失败');
    return false;
  }
}

export {
  sendGotifyNotification
};
