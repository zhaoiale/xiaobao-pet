const sharp = require('sharp');
const path = require('node:path');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
const incoming = path.join(root, 'incoming-assets');

(async () => {
  for (const f of ['q-avatar-cutout.png', 'q-body-cutout.png']) {
    const file = path.join(incoming, f);
    const meta = await sharp(file).metadata();
    // raw RGBA
    const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
    console.log(f, 'meta:', JSON.stringify(meta), 'rawChannels:', info.channels);
    const px = (x, y) => {
      const i = (y * info.width + x) * info.channels;
      return Array.from({ length: info.channels }, (_, k) => data[i + k]);
    };
    const w = info.width;
    console.log('  center(50%,50%):', px(Math.floor(w / 2), Math.floor(w / 2)));
    console.log('  bottom-center:', px(Math.floor(w / 2), w - 20));
    console.log('  corner tl:', px(5, 5));
    // 底部黑色横条区域采样
    console.log('  bottom row y=w-5 samples:', [0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9].map((r) => px(Math.floor(w * r), w - 5)));
  }
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
