const sharp = require('C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2\\node_modules\\sharp');
const path = require('node:path');
const src = 'D:\\桌面\\豆豆';
const out = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\doudou-assets\\ref';
const jobs = [
  // [文件, 输出, left, top, width, height]
  ['微信图片_20261214210031_243_245.jpg', 'ref-body.jpg', 0, 132, 1080, 2050],
  ['微信图片_20261214210034_246_245.jpg', 'ref-side.jpg', 0, 210, 1080, 1840],
  ['微信图片_20261214210041_253_245.jpg', 'ref-face.jpg', 0, 0, 1280, 2090],
];
(async () => {
  const fs = require('node:fs');
  fs.mkdirSync(out, { recursive: true });
  for (const [f, o, l, t, w, h] of jobs) {
    await sharp(path.join(src, f))
      .extract({ left: l, top: t, width: w, height: h })
      .jpeg({ quality: 92 })
      .toFile(path.join(out, o));
    const m = await sharp(path.join(out, o)).metadata();
    console.log(o, `${m.width}x${m.height}`);
  }
})();
