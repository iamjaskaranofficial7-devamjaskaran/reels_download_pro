'use strict';
const assert = require('node:assert/strict');
const core = require('../core.js');

assert.equal(core.isInstagramUrl('https://www.instagram.com/reel/ABC123/'), true);
assert.equal(core.isInstagramUrl('https://instagram.com/p/ABC123/'), true);
assert.equal(core.isInstagramUrl('https://l.instagram.com/?u=https%3A%2F%2Fexample.com'), true);
assert.equal(core.isInstagramUrl('https://example.com/reel/ABC123/'), false);
assert.equal(core.isInstagramUrl('javascript:alert(1)'), false);
assert.equal(core.isLikelyDirectVideoUrl('https://cdn.example.com/media/video.mp4?token=abc'), true);
assert.equal(core.isLikelyDirectVideoUrl('https://cdn.example.com/media/video.webm'), true);
assert.equal(core.isLikelyDirectVideoUrl('https://example.com/watch?v=123'), false);
assert.equal(core.parseHttpUrl('https://user:pass@example.com/v.mp4'), null);
assert.equal(core.parseHttpUrl('file:///tmp/v.mp4'), null);
assert.equal(core.isVideoMime('video/mp4; codecs="avc1"'), true);
assert.equal(core.isVideoMime('text/html'), false);
assert.equal(core.safeFilename('../hello:world.mp4'), '_hello_world.mp4');
assert.equal(core.safeFilename('', 'fallback.mp4'), 'fallback.mp4');
console.log('All ReelSave core tests passed.');
