// 确定性白底转透明 v2：硬阈值（无羽化，避免误伤浅色毛），阈值 240，低饱和判定
const sharp = require('sharp');
const path = require('node:path');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
const incoming = path.join(root, 'incoming-assets');

const BG_WHITE = 240;

async function cutoutWhite(input, output) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); // RGBA
  const out = Buffer.from(data);
  const w = info.width, h = info.height;
  let opaque = 0, semi = 0, transparent = 0;
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const white = r >= BG_WHITE && g >= BG_WHITE && b >= BG_WHITE && Math.max(r, g, b) - Math.min(r, g, b) < 12;
    if (white) {
      out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; out[o + 3] = 0;
      transparent++;
    } else {
      out[o + 3] = 255;
      opaque++;
    }
  }
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toFile(output);
  const total = w * h;
  console.log(JSON.stringify({
    file: path.basename(input), w, h,
    opaquePct: (opaque / total * 100).toFixed(1),
    semiPct: (semi / total * 100).toFixed(1),
    transparentPct: (transparent / total * 100).toFixed(1),
  }));
}

(async () => {
  for (const name of ['q-avatar-t.png', 'q-body-t.png']) {
    await cutoutWhite(path.join(incoming, name), path.join(incoming, name.replace('-t.png', '-cutout.png')));
  }
  console.log('CUTOUT_DONE');
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
