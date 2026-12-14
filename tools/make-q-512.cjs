const sharp = require('sharp');
const path = require('node:path');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
(async () => {
  const out = path.join(root, 'incoming-assets', 'q-avatar-512.png');
  await sharp(path.join(root, 'incoming-assets', 'q-avatar-cutout.png')).resize(512, 512, { fit: 'fill' }).png().toFile(out);
  const m = await sharp(out).metadata();
  console.log('q-avatar-512.png', JSON.stringify({ w: m.width, h: m.height, hasAlpha: m.hasAlpha }));
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
