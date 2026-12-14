/* 临时工具：把新下载的 walk 帧（JPEG 内容、.png 扩展名）转成真 PNG。用后即删。 */
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
(async () => {
  const dir = path.resolve(__dirname, '..', 'incoming-assets');
  for (const name of ['walk-01.png', 'walk-02.png', 'walk-03.png', 'walk-04.png', 'walk-05.png', 'walk-06.png']) {
    const file = path.join(dir, name);
    const tmp = file + '.conv.png';
    await sharp(file).png().toFile(tmp);
    fs.renameSync(tmp, file);
    const m = await sharp(file).metadata();
    console.log(`${name}: ${m.format} ${m.width}x${m.height}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
