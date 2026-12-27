import QRCode from 'qrcode';
import { COLORS, LATIN, drawBoard, drawScene, fitText } from './scene.js';
import { languageName } from './languages.js';

// Order is part of the link format. Older languages stay so results already shared still open.
const SHARE_LANGUAGES = ['en', 'es', 'fr', 'de', 'hi', 'ta', 'ja'];
const SHARE_EPOCH = Date.UTC(2020, 0, 1);

function toBase64Url(bytes) {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary).replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/u, '');
}

export function decodeShareToken(token) {
  try {
    const base64 = token.replace(/-/gu, '+').replace(/_/gu, '/') + '='.repeat((4 - token.length % 4) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const version = bytes[0];
    if ((version !== 1 && version !== 2) || bytes.length < 10 + bytes[1] || bytes.length !== (version === 2 ? 11 : 10) + bytes[1]) return null;
    const nameLength = bytes[1];
    const name = new TextDecoder().decode(bytes.subarray(2, 2 + nameLength));
    const offset = 2 + nameLength;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const days = view.getUint16(offset + 3, false);
    const date = new Date(SHARE_EPOCH + days * 86400000).toISOString().slice(0, 10);
    return {
      name,
      wpm: view.getUint16(offset, false),
      accuracy: bytes[offset + 2],
      date,
      language: SHARE_LANGUAGES[bytes[offset + 5]] || 'en',
      difficulty: bytes[offset + 6],
      minutes: Math.max(1, Math.min(60, version === 2 ? Math.ceil(view.getUint16(offset + 7, false) / 60) : bytes[offset + 7])),
      duration: version === 2 ? Math.max(15, Math.min(3600, view.getUint16(offset + 7, false))) : Math.max(60, Math.min(3600, bytes[offset + 7] * 60)),
    };
  } catch {
    return null;
  }
}

export function makeShareUrl(run, name) {
  const url = new URL(window.location.href);
  url.hash = '';
  url.search = '';
  const duration = Math.max(15, Math.min(3600, Math.round(Number(run.duration) || (Number(String(run.label || '').match(/\d+(?:\.\d+)?/u)?.[0]) || 1) * 60)));
  const nameBytes = new TextEncoder().encode(String(name || 'Typing learner').slice(0, 48));
  const bytes = new Uint8Array(11 + nameBytes.length);
  bytes[0] = 2;
  bytes[1] = nameBytes.length;
  bytes.set(nameBytes, 2);
  const offset = 2 + nameBytes.length;
  const view = new DataView(bytes.buffer);
  view.setUint16(offset, Math.max(0, Math.min(999, Math.round(Number(run.wpm) || 0))), false);
  bytes[offset + 2] = Math.max(0, Math.min(100, Math.round(Number(run.accuracy) || 0)));
  const dateValue = Date.parse(String(run.date || new Date().toISOString()).slice(0, 10) + 'T00:00:00Z');
  const days = Number.isFinite(dateValue) ? Math.max(0, Math.min(65535, Math.floor((dateValue - SHARE_EPOCH) / 86400000))) : 0;
  view.setUint16(offset + 3, days, false);
  bytes[offset + 5] = Math.max(0, SHARE_LANGUAGES.indexOf(run.language || 'en'));
  bytes[offset + 6] = Math.max(1, Math.min(5, Number(run.difficulty) || 1));
  view.setUint16(offset + 7, duration, false);
  url.searchParams.set('r', toBase64Url(bytes));
  return url.toString();
}

export function makePassageChallengeUrl({ language, difficulty, duration, layout, passageIds = [], passageText = '' }) {
  const url = new URL(window.location.href);
  url.hash = '';
  url.search = '';
  const payload = {
    v: 1,
    l: String(language || 'en').slice(0, 8),
    d: Math.max(1, Math.min(5, Number(difficulty) || 1)),
    t: Math.max(15, Math.min(3600, Math.round(Number(duration) || 60))),
    k: { krutidev: 'k', hinglish: 'h' }[layout] || 'u',
  };
  const cleanText = String(passageText || '').trim();
  if (cleanText) payload.p = cleanText.slice(0, 6000);
  else payload.i = passageIds.filter((id) => typeof id === 'string').slice(0, 12).map((id) => id.slice(0, 64));
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  url.searchParams.set('c', toBase64Url(bytes));
  return url.toString();
}

export function decodePassageChallenge(token) {
  try {
    if (!token || token.length > 11000) return null;
    const base64 = token.replace(/-/gu, '+').replace(/_/gu, '/') + '='.repeat((4 - token.length % 4) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    const languages = new Set(['en', 'hi']);
    if (payload?.v !== 1 || !languages.has(payload.l)) return null;
    const difficulty = Number(payload.d);
    const duration = Number(payload.t);
    if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5 || !Number.isInteger(duration) || duration < 15 || duration > 3600) return null;
    const passageText = typeof payload.p === 'string' ? payload.p.slice(0, 6000).trim() : '';
    const passageIds = Array.isArray(payload.i) ? payload.i.filter((id) => typeof id === 'string').slice(0, 12).map((id) => id.slice(0, 64)) : [];
    if (!passageText && !passageIds.length) return null;
    return { language: payload.l, difficulty, duration, layout: (payload.l === 'hi' && { k: 'krutidev', h: 'hinglish' }[payload.k]) || 'unicode', passageText, passageIds };
  } catch {
    return null;
  }
}

const WIDTH = 1080;
const HEIGHT = 1350;

function drawPoster(context, { run, name, qr, host }, time) {
  drawScene(context, { width: WIDTH, ground: 560, time });
  context.fillStyle = COLORS.platform;
  context.fillRect(0, 560, WIDTH, HEIGHT - 560);
  context.fillStyle = COLORS.yellow;
  for (let x = 6; x < WIDTH; x += 36) context.fillRect(x, 572, 24, 12);

  drawBoard(context, 80, 640, 920, 420, 80);
  context.fillStyle = COLORS.black;
  context.textAlign = 'center';
  fitText(context, name.toLocaleUpperCase(), 540, 734, 840, 76, '800');
  context.fillRect(130, 764, 820, 5);
  context.font = '800 214px ' + LATIN;
  context.textAlign = 'left';
  const speed = String(run.wpm);
  context.fillText(speed, 126, 950);
  const after = 126 + context.measureText(speed).width + 24;
  context.font = '700 44px ' + LATIN;
  context.fillText('words per', after, 890);
  context.fillText('minute', after, 938);
  context.textAlign = 'right';
  context.font = '800 104px ' + LATIN;
  context.fillText(run.accuracy + '%', 950, 890);
  context.font = '700 44px ' + LATIN;
  context.fillText('accurate', 950, 938);
  context.textAlign = 'center';
  const about = (run.names?.en ? run.names.en + ', ' : '') + languageName(run.language) + ', level ' + (run.difficulty || 1);
  fitText(context, about, 540, 1020, 820, 38, '600');

  context.fillStyle = COLORS.night;
  context.fillRect(0, 1140, WIDTH, 210);
  context.fillStyle = '#fff';
  context.fillRect(80, 1110, 200, 200);
  context.drawImage(qr, 88, 1118, 184, 184);
  context.textAlign = 'left';
  context.font = '800 58px ' + LATIN;
  context.fillText('Can you type faster?', 320, 1226);
  context.fillStyle = COLORS.yellow;
  fitText(context, 'Scan, or visit ' + host, 320, 1284, 690, 36, '600');
}

async function posterDetails(run, name) {
  const shareUrl = makeShareUrl(run, name);
  const qr = new Image();
  qr.src = await QRCode.toDataURL(shareUrl, { errorCorrectionLevel: 'M', margin: 1, width: 368, color: { dark: '#000000', light: '#ffffff' } });
  await qr.decode();
  await Promise.all(['800', '700', '600'].map((weight) => document.fonts.load(weight + ' 40px ' + LATIN)));
  return { run, name, qr, shareUrl, host: new URL(shareUrl).host.replace(/^www\./u, '') };
}
function canvasOf(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export async function createResultPoster(run, name) {
  const details = await posterDetails(run, name);
  const canvas = canvasOf(WIDTH, HEIGHT);
  drawPoster(canvas.getContext('2d'), details, 0.46);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The result poster could not be created.');
  return { blob, shareUrl: details.shareUrl, dataUrl: canvas.toDataURL('image/png') };
}

// The same poster with the train passing through, as a looping GIF.
export async function createResultGif(run, name) {
  const { GIFEncoder, applyPalette, quantize } = await import('gifenc');
  const details = await posterDetails(run, name);
  const scale = 0.5;
  const canvas = canvasOf(WIDTH * scale, HEIGHT * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.scale(scale, scale);
  const gif = GIFEncoder();
  const frames = 44;
  let palette;
  for (let frame = 0; frame < frames; frame += 1) {
    drawPoster(context, details, frame / frames);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    // One palette for every frame, taken with the train in view, stops colours flickering.
    if (!palette) {
      drawPoster(context, details, 0.46);
      palette = quantize(context.getImageData(0, 0, canvas.width, canvas.height).data, 96);
    }
    gif.writeFrame(applyPalette(data, palette), canvas.width, canvas.height, { palette: frame ? undefined : palette, delay: 60 });
    if (frame % 4 === 3) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}

export function downloadPoster(blob, name = 'typingforge-result.png') {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
