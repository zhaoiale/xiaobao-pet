/* 临时工具：水平翻转 sleep-05 源图使其与其他帧同向。用后即删。 */
const sharp = require('sharp');
const path = require('path');
(async () => {
  const f = path.resolve(__dirname, '..', 'incoming-assets', 'sleep-05.png');
  await sharp(f).flop().toFile(f + '.fixed.png');
  require('fs').renameSync(f + '.fixed.png', f);
  const m = await sharp(f).metadata();
  console.log('flipped sleep-05:', m.format, m.width + 'x' + m.height);
})().catch((e) => { console.error(e); process.exit(1); });
