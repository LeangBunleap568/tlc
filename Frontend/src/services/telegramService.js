export const STORE_TELEGRAM = 'https://t.me/';

export function telegramShareUrl(mapUrl, text) {
  return (
    'https://t.me/share/url?url=' +
    encodeURIComponent(mapUrl || 'https://t.me') +
    '&text=' +
    encodeURIComponent(text)
  );
}
