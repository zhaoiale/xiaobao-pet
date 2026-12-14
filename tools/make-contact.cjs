/* 临时工具：把 sleep/walk 帧拼成横向联系表以便目视对比朝向与姿势。用后即删。 */
const sharp = require('sharp');
const path = require('path');

const pet = path.resolve(__dirname, '..', 'src', 'assets', 'pet');
const out = path.resolve(__dirname, '..', '.build');

async function strip(name) {
  const thumb = 160;
  const imgs = [];
  for (let i = 1; i <= 6; i++) {
    const file = path.join(pet, `${name}-0${i}.png`);
    const img = sharp(file).resize(thumb, thumb, { fit: 'contain' }).png();
    imgs.push((await img.toBuffer()));
  }
  const canvas = await sharp({
    create: { width: thumb * 6 + 40, height: thumb + 20, channels: 4, background: { r: 240, g: 240, b: 240, alpha: 255 } },
  }).composite(imgs.map((b, i) => ({ input: b, left: 10 + i * (thumb + 4), top: 10 }))).png().toBuffer();
  await sharp(canvas).toFile(path.join(out, `${name}-contact.png`));
  console.log(`${name}-contact.png done`);
}

(async () => {
  await strip('sleep');
  await strip('walk');
})().catch((e) => { console.error(e); process.exit(1); });
