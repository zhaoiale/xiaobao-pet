/* 临时工具：定量检测 sleep/walk 帧朝向一致性。用后即删。 */
const sharp = require('sharp');
const path = require('path');

const pet = path.resolve(__dirname, '..', 'src', 'assets', 'pet');

async function loadSmall(name) {
  // 128x128 RGBA 原始像素
  const { data, info } = await sharp(path.join(pet, name)).resize(128, 128, { fit: 'contain' }).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

async function analyze(prefix) {
  const imgs = [];
  for (let i = 1; i <= 6; i++) imgs.push(await loadSmall(`${prefix}-0${i}.png`));
  console.log(`== ${prefix} ==`);
  // 深色面罩质心
  for (let i = 0; i < 6; i++) {
    const { data, w, h } = imgs[i];
    let sx = 0, cnt = 0;
    for (let p = 0; p < data.length; p += 4) {
      const r = data[p], g = data[p + 1], b = data[p + 2], a = data[p + 3];
      if (a > 40 && r < 90 && g < 90 && b < 90) { const x = (p / 4) % w; sx += x; cnt++; }
    }
    console.log(`  ${prefix}-0${i + 1}: dark centroid x=${cnt ? (sx / cnt / w).toFixed(3) : -1} (0=left 1=right) darkpx=${cnt}`);
  }
  // 与帧1 及帧1镜像的相似度（缩小版平均绝对差）
  const ref = imgs[0];
  const refMirror = { data: Buffer.alloc(ref.data.length), w: ref.w, h: ref.h };
  for (let y = 0; y < ref.h; y++) for (let x = 0; x < ref.w; x++) {
    const src = (y * ref.w + x) * 4, dst = (y * ref.w + (ref.w - 1 - x)) * 4;
    refMirror.data[dst] = ref.data[src]; refMirror.data[dst + 1] = ref.data[src + 1];
    refMirror.data[dst + 2] = ref.data[src + 2]; refMirror.data[dst + 3] = ref.data[src + 3];
  }
  const diff = (a, b) => {
    let t = 0, c = 0;
    for (let p = 0; p < a.data.length; p += 4) {
      if (a.data[p + 3] > 40 || b.data[p + 3] > 40) {
        t += Math.abs(a.data[p] - b.data[p]) + Math.abs(a.data[p + 1] - b.data[p + 1]) + Math.abs(a.data[p + 2] - b.data[p + 2]);
        c++;
      }
    }
    return c ? t / c : 999;
  };
  for (let i = 1; i < 6; i++) {
    const sOrig = diff(ref, imgs[i]);
    const sMirr = diff(refMirror, imgs[i]);
    console.log(`  vs frame1 ${prefix}-0${i + 1}: orig=${sOrig.toFixed(1)} mirror=${sMirr.toFixed(1)} ${sMirr < sOrig ? '<- MIRROR-LIKE' : ''}`);
  }
}

(async () => { await analyze('sleep'); await analyze('walk'); })().catch((e) => { console.error(e); process.exit(1); });
