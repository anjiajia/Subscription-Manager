function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    
    const hostname = parsed.hostname.toLowerCase();
    
    const privatePatterns = [
      /^127\./,
      /^0\./,
      /^localhost$/,
      /^::1$/,
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^100\.(6[4-9]|[7-9][0-9]|1[0-1][0-9]|12[0-7])\./,
      /^169\.254\./,
      /^fc00:/i,
      /^fe80:/i
    ];
    
    for (const pattern of privatePatterns) {
      if (pattern.test(hostname)) {
        return false;
      }
    }
    
    return true;
  } catch (error) {
    return false;
  }
}

async function generateSign(secret, timestamp) {
  const encoder = new TextEncoder();
  const stringToSign = timestamp + '\n' + secret;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(stringToSign));
  const signatureBase64 = btoa(String.fromCharCode(...new Uint8Array(signature)));
  return encodeURIComponent(signatureBase64);
}

async function sendDingTalkNotification(title, content, config) {
  try {
    const webhookUrl = (config.DINGTALK_WEBHOOK || '').trim();
    const secret = (config.DINGTALK_SECRET || '').trim();

    if (!webhookUrl) {
      return false;
    }

    if (!isSafeUrl(webhookUrl)) {
      console.error('[钉钉机器人] URL 不安全或被阻止');
      return false;
    }

    let url = webhookUrl;
    
    if (secret) {
      const timestamp = Date.now().toString();
      const sign = await generateSign(secret, timestamp);
      url = `${webhookUrl}&timestamp=${timestamp}&sign=${sign}`;
    }

    const msgType = config.DINGTALK_MSG_TYPE || 'text';
    let messageData;

    const textContent = `${title}\n\n${content}`;

    if (msgType === 'markdown') {
      messageData = {
        msgtype: 'markdown',
        markdown: {
          title: title,
          text: `# ${title}\n\n${content}`
        }
      };
    } else if (msgType === 'actionCard') {
      messageData = {
        msgtype: 'actionCard',
        actionCard: {
          title: title,
          text: textContent,
          btnOrientation: '0',
          singleTitle: '查看详情',
          singleURL: config.DINGTALK_SINGLE_URL || ''
        }
      };
    } else {
      messageData = {
        msgtype: 'text',
        text: {
          content: textContent
        }
      };
    }

    const atMobiles = (config.DINGTALK_AT_MOBILES || '').split(',')
      .map(m => m.trim())
      .filter(m => m);

    if (config.DINGTALK_AT_ALL === 'true') {
      if (messageData.text) {
        messageData.text.at = { isAtAll: true };
      } else if (messageData.markdown) {
        messageData.markdown.at = { isAtAll: true };
      }
    }

    if (atMobiles.length > 0) {
      if (messageData.text) {
        messageData.text.at = { ...messageData.text.at, atMobiles };
      } else if (messageData.markdown) {
        messageData.markdown.at = { ...messageData.markdown.at, atMobiles };
      }
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messageData)
    });

    if (response.ok) {
      const responseText = await response.text();
      try {
        const result = JSON.parse(responseText);
        if (result.errcode === 0) {
          return true;
        } else {
          console.error('[钉钉机器人] 发送失败，错误码:', result.errcode, '错误信息:', result.errmsg);
          return false;
        }
      } catch (parseError) {
        console.error('[钉钉机器人] 解析响应失败:', parseError);
        return false;
      }
    } else {
      console.error('[钉钉机器人] HTTP请求失败，状态码:', response.status);
      return false;
    }
  } catch (error) {
    console.error('[钉钉机器人] 发送通知失败');
    return false;
  }
}

export { sendDingTalkNotification };
