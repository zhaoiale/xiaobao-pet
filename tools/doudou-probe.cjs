const sharp = require('C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2\\node_modules\\sharp');
const fs = require('node:fs');
const path = require('node:path');
const dir = 'D:\\桌面\\豆豆';
(async () => {
  const files = fs.readdirSync(dir).filter(f => /\.jpe?g$/i.test(f)).sort();
  for (const f of files) {
    try {
      const m = await sharp(path.join(dir, f)).metadata();
      console.log(`${f}  ${m.width}x${m.height}`);
    } catch (e) { console.log(`${f} ERR ${e.message}`); }
  }
})();
