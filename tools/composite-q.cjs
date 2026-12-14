const sharp = require('sharp');
const path = require('node:path');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
const incoming = path.join(root, 'incoming-assets');

async function checkerboardComposite(input, output, size = 512) {
  const cell = 32;
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true }); // RGB, 3ch
  const { data: alphaData } = await sharp(input).raw().toBuffer({ resolveWithObject: true }); // RGBA, 4ch
  const w = info.width, h = info.height;
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const o4 = i * 4, o3 = i * 3;
    const cx = Math.floor((i % w) / cell);
    const cy = Math.floor(Math.floor(i / w) / cell);
    const shade = (cx + cy) % 2 === 0 ? 255 : 200;
    const a = alphaData[o4 + 3];
    const t = a / 255;
    out[o4] = Math.round(data[o3] * t + shade * (1 - t));
    out[o4 + 1] = Math.round(data[o3 + 1] * t + shade * (1 - t));
    out[o4 + 2] = Math.round(data[o3 + 2] * t + shade * (1 - t));
    out[o4 + 3] = 255;
  }
  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).resize(size, size).png().toFile(output);
}

(async () => {
  for (const name of ['q-avatar-cutout.png', 'q-body-cutout.png']) {
    await checkerboardComposite(path.join(incoming, name), path.join(incoming, name.replace('.png', '-checker.png')));
  }
  console.log('COMPOSITE_DONE');
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
