(function () {
  'use strict';
  const core = window.ReelSaveCore;
  const $ = (id) => document.getElementById(id);
  const urlTab = $('url-tab');
  const fileTab = $('file-tab');
  const urlPanel = $('url-panel');
  const filePanel = $('file-panel');
  const urlInput = $('video-url');
  const status = $('status-message');
  const fileInput = $('video-file');
  const dropZone = $('drop-zone');
  const selectedFile = $('selected-file');
  const fileDownload = $('file-download');
  let chosenFile = null;
  let selectedObjectUrl = null;

  function showStatus(message, type) {
    status.textContent = '';
    status.className = 'status-message' + (type ? ' ' + type : '');
    status.hidden = false;
    status.textContent = message;
  }

  function clearStatus() {
    status.hidden = true;
    status.textContent = '';
    status.className = 'status-message';
  }

  function setTab(name) {
    const useUrl = name === 'url';
    urlTab.classList.toggle('active', useUrl);
    fileTab.classList.toggle('active', !useUrl);
    urlTab.setAttribute('aria-selected', String(useUrl));
    fileTab.setAttribute('aria-selected', String(!useUrl));
    urlPanel.hidden = !useUrl;
    filePanel.hidden = useUrl;
    clearStatus();
  }

  function triggerDownload(blob, filename) {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = core.safeFilename(filename, 'video-download.mp4');
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  }

  function formatSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return 'Unknown size';
    if (bytes < 1024) return bytes + ' B';
    const units = ['KB', 'MB', 'GB', 'TB'];
    let size = bytes / 1024;
    let index = 0;
    while (size >= 1024 && index < units.length - 1) { size /= 1024; index += 1; }
    return size.toFixed(size >= 100 ? 0 : 1) + ' ' + units[index];
  }

  function chooseFile(file) {
    clearStatus();
    if (!file) return;
    const supportedByMime = file.type && file.type.toLowerCase().startsWith('video/');
    const supportedByName = /\.(mp4|m4v|mov|webm|ogv|ogg|avi|mkv)$/i.test(file.name);
    if (!supportedByMime && !supportedByName) {
      showStatus('Please select a video file (for example MP4, WebM or MOV).', 'error');
      return;
    }
    chosenFile = file;
    $('file-name').textContent = file.name;
    $('file-size').textContent = formatSize(file.size);
    selectedFile.hidden = false;
    dropZone.hidden = true;
    fileDownload.disabled = false;
  }

  function resetFile() {
    chosenFile = null;
    fileInput.value = '';
    selectedFile.hidden = true;
    dropZone.hidden = false;
    fileDownload.disabled = true;
    clearStatus();
  }

  async function pasteFromClipboard() {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('Clipboard permission is unavailable.');
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { showStatus('Your clipboard is empty.', 'error'); return; }
      urlInput.value = text.trim();
      clearStatus();
      urlInput.focus();
    } catch (_) {
      showStatus('Clipboard access was blocked. Press and hold the input field, then choose Paste.', 'error');
    }
  }

  async function downloadFromUrl() {
    clearStatus();
    const value = urlInput.value.trim();
    if (!value) { showStatus('Paste a direct video file URL first.', 'error'); urlInput.focus(); return; }
    if (core.isInstagramUrl(value)) {
      showStatus('This is an Instagram page link, not a direct video file. Instagram does not provide a public official download endpoint for arbitrary Reel URLs. For a Reel you own, use Instagram’s in-app download option when available or request your data in Accounts Center.', 'error');
      return;
    }
    const parsed = core.parseHttpUrl(value);
    if (!parsed) { showStatus('Please enter a valid HTTP or HTTPS video URL. Links with embedded usernames or passwords are not accepted.', 'error'); return; }
    const button = $('url-download');
    button.disabled = true;
    button.querySelector('span').textContent = 'Checking video…';
    try {
      const response = await fetch(parsed.href, { method: 'GET', mode: 'cors', credentials: 'omit', redirect: 'follow' });
      if (!response.ok) throw new Error('The video host returned HTTP ' + response.status + '.');
      if (response.type === 'opaque') throw new Error('The source does not allow browser access.');
      const contentType = response.headers.get('content-type') || '';
      const disposition = response.headers.get('content-disposition') || '';
      const hasVideoType = core.isVideoMime(contentType);
      const hasVideoExtension = core.isLikelyDirectVideoUrl(response.url || parsed.href);
      if (!hasVideoType && !hasVideoExtension) {
        throw new Error('The URL did not return a recognized video file. Use a direct MP4/WebM/MOV file URL, not a webpage.');
      }
      showStatus('Downloading the available source file…');
      const blob = await response.blob();
      if (!blob.size) throw new Error('The video file is empty.');
      let filename = '';
      const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const basic = disposition.match(/filename="?([^";]+)"?/i);
      if (encoded) { try { filename = decodeURIComponent(encoded[1]); } catch (_) { filename = encoded[1]; } }
      else if (basic) filename = basic[1];
      if (!filename) filename = decodeURIComponent(new URL(response.url || parsed.href).pathname.split('/').pop() || 'video-download.mp4');
      if (!/\.(mp4|m4v|mov|webm|ogv|ogg|avi|mkv)$/i.test(filename)) filename += hasVideoType && /webm/i.test(contentType) ? '.webm' : '.mp4';
      triggerDownload(blob, filename);
      showStatus('Your video download has started. The file is saved in the quality supplied by its source.', 'success');
    } catch (error) {
      const message = error && error.message ? error.message : 'The video could not be downloaded.';
      const corsLikely = /failed to fetch|networkerror|load failed|cors/i.test(message);
      showStatus(corsLikely ? 'Your browser could not access that video host. It may block cross-origin downloads (CORS), require a login, or use an expired link. Try a direct video URL from a host that allows browser access.' : message, 'error');
    } finally {
      button.disabled = false;
      button.querySelector('span').textContent = 'Download video';
    }
  }

  urlTab.addEventListener('click', () => setTab('url'));
  fileTab.addEventListener('click', () => setTab('file'));
  $('paste-button').addEventListener('click', pasteFromClipboard);
  $('url-download').addEventListener('click', downloadFromUrl);
  urlInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') downloadFromUrl(); });
  fileInput.addEventListener('change', () => chooseFile(fileInput.files && fileInput.files[0]));
  $('remove-file').addEventListener('click', resetFile);
  fileDownload.addEventListener('click', () => {
    if (!chosenFile) return;
    triggerDownload(chosenFile, chosenFile.name || 'my-video.mp4');
    showStatus('Your selected video is being saved to your device. The original file is kept unchanged.', 'success');
  });
  ['dragenter', 'dragover'].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); dropZone.classList.add('drag-over'); }));
  ['dragleave', 'drop'].forEach((name) => dropZone.addEventListener(name, (event) => { event.preventDefault(); dropZone.classList.remove('drag-over'); }));
  dropZone.addEventListener('drop', (event) => chooseFile(event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]));
  $('year').textContent = String(new Date().getFullYear());
  window.addEventListener('beforeunload', () => { if (selectedObjectUrl) URL.revokeObjectURL(selectedObjectUrl); });
})();
