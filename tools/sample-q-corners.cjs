const sharp = require('sharp');
const path = require('node:path');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2\\incoming-assets';
(async () => {
  for (const f of ['q-avatar-t.png', 'q-body-t.png']) {
    const file = path.join(root, f);
    const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const px = (x, y) => {
      const i = (y * info.width + x) * info.channels;
      return [data[i], data[i + 1], data[i + 2]];
    };
    const corners = {
      tl: px(10, 10), tr: px(info.width - 10, 10),
      bl: px(10, info.height - 10), br: px(info.width - 10, info.height - 10),
      center: px(Math.floor(info.width / 2), Math.floor(info.height / 2)),
    };
    console.log(f, JSON.stringify(corners));
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
