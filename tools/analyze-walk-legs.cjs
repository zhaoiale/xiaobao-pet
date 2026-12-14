/* 临时工具：分析 walk 帧腿部运动分布。将帧间差分按 前/后 与 上/下 区域统计。 */
const sharp = require('sharp');
const path = require('path');

const pet = path.resolve(__dirname, '..', 'src', 'assets', 'pet');
const SIZE = 256;

async function load(name) {
  const { data, info } = await sharp(path.join(pet, name)).resize(SIZE, SIZE, { fit: 'contain' }).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

(async () => {
  const imgs = [];
  for (let i = 1; i <= 6; i++) imgs.push(await load(`walk-0${i}.png`));
  console.log('== walk 帧间差分（相邻帧）==');
  console.log('区域划分：下半=腿区(y>0.55)；前部=朝右行走的前半(x>0.5) 后部=后半(x<0.5)');
  for (let i = 0; i < 5; i++) {
    const a = imgs[i], b = imgs[i + 1];
    let body = 0, legs = 0, legsFront = 0, legsRear = 0, torso = 0;
    for (let y = 0; y < a.h; y++) {
      for (let x = 0; x < a.w; x++) {
        const p = (y * a.w + x) * 4;
        const aa = a.data[p + 3], ba = b.data[p + 3];
        if (aa < 30 && ba < 30) continue;
        const d = Math.abs(a.data[p] - b.data[p]) + Math.abs(a.data[p + 1] - b.data[p + 1]) + Math.abs(a.data[p + 2] - b.data[p + 2]);
        if (d < 18) continue; // 忽略微小差异
        body += d;
        const nx = x / a.w, ny = y / a.h;
        if (ny > 0.55) {
          legs += d;
          if (nx > 0.5) legsFront += d; else legsRear += d;
        } else {
          torso += d;
        }
      }
    }
    console.log(`frame${i + 1}->frame${i + 2}: body=${body.toFixed(0)} 腿区=${legs.toFixed(0)}(${legs ? (legs / body * 100).toFixed(0) : 0}%) 腿前=${legsFront.toFixed(0)} 腿后=${legsRear.toFixed(0)} 躯干=${torso.toFixed(0)}`);
  }
  // 主体包围盒变化（是否整体位移/高度起伏）
  console.log('== 主体包围盒 ==');
  for (let i = 0; i < 6; i++) {
    const img = imgs[i];
    let minX = img.w, maxX = 0, minY = img.h, maxY = 0, cnt = 0;
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] > 30) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y; cnt++;
      }
    }
    console.log(`walk-0${i + 1}: bbox x[${minX}-${maxX}] y[${minY}-${maxY}] w=${maxX - minX} h=${maxY - minY} px=${cnt}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
