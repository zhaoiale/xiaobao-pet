/* 临时工具：walk 帧大图联系表（每帧 300px）用于目视检查腿姿。用后即删。 */
const sharp = require('sharp');
const path = require('path');
(async () => {
  const pet = path.resolve(__dirname, '..', 'src', 'assets', 'pet');
  const out = path.resolve(__dirname, '..', '.build');
  const thumb = 300;
  const imgs = [];
  for (let i = 1; i <= 6; i++) {
    const b = await sharp(path.join(pet, `walk-0${i}.png`)).resize(thumb, thumb, { fit: 'contain' }).png().toBuffer();
    imgs.push(b);
  }
  const canvas = await sharp({
    create: { width: thumb * 6 + 7 * 6, height: thumb + 12, channels: 4, background: { r: 245, g: 245, b: 245, alpha: 255 } },
  }).composite(imgs.map((b, i) => ({ input: b, left: 6 + i * (thumb + 6), top: 6 }))).png().toBuffer();
  await sharp(canvas).toFile(path.join(out, 'walk-contact-big.png'));
  console.log('walk-contact-big.png done');
})().catch((e) => { console.error(e); process.exit(1); });
