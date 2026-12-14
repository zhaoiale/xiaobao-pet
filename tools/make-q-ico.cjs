// 手写 PNG-in-ICO：从 Q 版头像生成多档尺寸 ICO（16/32/48/64/256），Vista+ 标准格式
const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs');
const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
const incoming = path.join(root, 'incoming-assets');

const SIZES = [16, 32, 48, 64, 256];

(async () => {
  const source = path.join(incoming, 'q-avatar-cutout.png');
  const pngs = [];
  for (const size of SIZES) {
    const png = await sharp(source).resize(size, size, { fit: 'fill' }).png().toBuffer();
    pngs.push({ size, png });
  }
  // ICO 文件头
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);      // reserved
  header.writeUInt16LE(1, 2);      // type: icon
  header.writeUInt16LE(pngs.length, 4); // count
  const entries = [];
  let offset = 6 + pngs.length * 16;
  for (const { size, png } of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);  // width (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1);  // height
    entry.writeUInt8(0, 2);                       // palette
    entry.writeUInt8(0, 3);                       // reserved
    entry.writeUInt16LE(1, 4);                    // planes
    entry.writeUInt16LE(32, 6);                   // bpp
    entry.writeUInt32LE(png.length, 8);           // size
    entry.writeUInt32LE(offset, 12);              // offset
    entries.push(entry);
    offset += png.length;
  }
  const body = Buffer.concat(pngs.map((p) => p.png));
  const ico = Buffer.concat([header, ...entries, body]);
  const outDir = path.join(root, 'build');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'icon.ico');
  fs.writeFileSync(outPath, ico);
  console.log('icon.ico written:', outPath, 'bytes:', ico.length, 'sizes:', SIZES.join('/'));
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
