const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = process.argv[2] || 'incoming-assets';
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png'));
  const noAlpha = [];
  const lowAlpha = [];
  const lines = [];
  for (const f of files) {
    const p = path.join(dir, f);
    try {
      const meta = await sharp(p).metadata();
      let alphaPct = -1;
      if (meta.hasAlpha) {
        const { data, info } = await sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        let opaque = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i + 3] >= 250) opaque += 1;
        alphaPct = Math.round((opaque / (info.width * info.height)) * 1000) / 10;
      }
      lines.push(`${f}\thasAlpha=${meta.hasAlpha}\topaquePct=${alphaPct}`);
      if (!meta.hasAlpha) noAlpha.push(f);
      else if (alphaPct < 0.5) lowAlpha.push(`${f}(${alphaPct}%)`);
    } catch (e) {
      lines.push(`${f}\tERR ${String(e).slice(0, 50)}`);
      noAlpha.push(f);
    }
  }
  console.log(lines.join('\n'));
  console.log('=== SUMMARY ===');
  console.log('files:', files.length);
  console.log('noAlpha:', JSON.stringify(noAlpha));
  console.log('veryLowAlpha(<0.5%):', JSON.stringify(lowAlpha));
})();
