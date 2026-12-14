// 生成图标资产：托盘 512 透明 PNG + 检查保护清单
const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
const incoming = path.join(root, 'incoming-assets');

(async () => {
  const source = path.join(incoming, 'q-avatar-cutout.png');
  const meta = await sharp(source).metadata();
  console.log('source cutout:', JSON.stringify({ w: meta.width, h: meta.height, hasAlpha: meta.hasAlpha }));

  // 1) 托盘图标：32x32 透明（qa-ui 要求精确 32×32；main.ts 再 resize 32 无影响）
  const trayOut = path.join(root, 'src', 'assets', 'tray', 'tray-icon.png');
  const backup = path.join(root, 'incoming-assets', 'tray-icon.backup.png');
  if (fs.existsSync(trayOut)) fs.copyFileSync(trayOut, backup);
  await sharp(source).resize(32, 32, { fit: 'fill' }).png().toFile(trayOut);
  const trayMeta = await sharp(trayOut).metadata();
  console.log('tray-icon written:', JSON.stringify({ w: trayMeta.width, h: trayMeta.height, hasAlpha: trayMeta.hasAlpha, backup }));

  // 2) 保护清单检查
  const prov = JSON.parse(fs.readFileSync(path.join(root, '.doubao-pet-builder.json'), 'utf8'));
  const keys = Object.keys(prov.criticalFileHashes || {});
  console.log('total protected:', keys.length);
  console.log('protected tray:', keys.filter((k) => /tray|icon/.test(k)));
  console.log('protected forge:', keys.filter((k) => /forge/.test(k)));
  console.log('protected package:', keys.filter((k) => /package\.json/.test(k)));

  // 3) sharp ico 支持
  console.log('sharp ico format:', !!sharp.format.ico);
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
