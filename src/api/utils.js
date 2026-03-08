const CATEGORY_SEPARATOR_REGEX = /[\/，,\s]+/;

function getCookieValue(cookieString, key) {
  if (!cookieString) return null;
  const match = cookieString.match(new RegExp('(^| )' + key + '=([^;]+)'));
  return match ? match[2] : null;
}

function generateRandomSecret() {
  const buffer = new Uint8Array(64);
  crypto.getRandomValues(buffer);
  let result = '';
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=+[]{}|;:,.<>?';
  for (let i = 0; i < buffer.length; i++) {
    result += chars.charAt(buffer[i] % chars.length);
  }
  return result;
}

function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    
    if (parsed.protocol !== 'https:') {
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

function constantTimeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

function maskUrl(url) {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname;
    const maskedHostname = hostname.substring(0, 3) + '***' + hostname.substring(hostname.lastIndexOf('.'));
    return parsed.protocol + '//' + maskedHostname + parsed.pathname;
  } catch {
    return url.substring(0, Math.min(url.length, 20)) + '...';
  }
}

function extractTagsFromSubscriptions(subscriptions = []) {
  const tagSet = new Set();
  (subscriptions || []).forEach(sub => {
    if (!sub || typeof sub !== 'object') return;
    if (Array.isArray(sub.tags)) {
      sub.tags.forEach(tag => {
        if (typeof tag === 'string' && tag.trim().length > 0) {
          tagSet.add(tag.trim());
        }
      });
    }
    if (typeof sub.category === 'string') {
      sub.category.split(CATEGORY_SEPARATOR_REGEX)
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)
        .forEach(tag => tagSet.add(tag));
    }
    if (typeof sub.customType === 'string' && sub.customType.trim().length > 0) {
      tagSet.add(sub.customType.trim());
    }
  });
  return Array.from(tagSet);
}

function sanitizeNotificationHours(input) {
  const raw = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : [];

  return raw
    .map(value => String(value).trim())
    .filter(value => value.length > 0)
    .map(value => {
      const upperValue = value.toUpperCase();
      if (upperValue === '*' || upperValue === 'ALL') {
        return '*';
      }
      const numeric = Number(upperValue);
      if (!isNaN(numeric)) {
        return String(Math.max(0, Math.min(23, Math.floor(numeric)))).padStart(2, '0');
      }
      return upperValue;
    });
}

export {
  CATEGORY_SEPARATOR_REGEX,
  getCookieValue,
  generateRandomSecret,
  extractTagsFromSubscriptions,
  sanitizeNotificationHours,
  isSafeUrl,
  constantTimeCompare,
  maskUrl
};
