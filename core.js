(function (root) {
  'use strict';

  const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com', 'm.instagram.com', 'l.instagram.com']);
  const VIDEO_EXTENSIONS = /\.(mp4|m4v|mov|webm|ogv|ogg|avi|mkv)(?:$|[?#])/i;

  function parseHttpUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const parsed = new URL(value.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      if (parsed.username || parsed.password) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function isInstagramUrl(value) {
    const parsed = parseHttpUrl(value);
    if (!parsed) return false;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (!INSTAGRAM_HOSTS.has(host)) return false;
    return /^\/(reel|reels|p|tv)\//i.test(parsed.pathname) || parsed.pathname === '/';
  }

  function isLikelyDirectVideoUrl(value) {
    const parsed = parseHttpUrl(value);
    if (!parsed) return false;
    return VIDEO_EXTENSIONS.test(parsed.pathname);
  }

  function isVideoMime(value) {
    return typeof value === 'string' && /^video\//i.test(value.split(';')[0].trim());
  }

  function safeFilename(value, fallback) {
    const cleanFallback = (fallback || 'video-download.mp4').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
    if (typeof value !== 'string' || !value.trim()) return cleanFallback;
    const sanitized = value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').slice(0, 140);
    return sanitized || cleanFallback;
  }

  const api = { parseHttpUrl, isInstagramUrl, isLikelyDirectVideoUrl, isVideoMime, safeFilename };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ReelSaveCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
