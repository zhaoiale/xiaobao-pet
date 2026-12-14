const sharp = require('sharp');
const path = require('node:path');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2\\incoming-assets';
(async () => {
  for (const f of ['q-avatar-t.png', 'q-body-t.png']) {
    const file = path.join(root, f);
    const m = await sharp(file).metadata();
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let opaque = 0, transparent = 0, total = 0;
    for (let i = 3; i < data.length; i += 4) {
      total++;
      if (data[i] < 250) opaque++;
      if (data[i] < 10) transparent++;
    }
    console.log(f, JSON.stringify({
      w: m.width, h: m.height, format: m.format, hasAlpha: m.hasAlpha,
      opaquePct: (opaque / total * 100).toFixed(1),
      transparentPct: (transparent / total * 100).toFixed(1),
    }));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
