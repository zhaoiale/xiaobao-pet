import { semanticCutout } from './semantic-cutout.mjs';
import path from 'node:path';
import sharp from 'sharp';

const root = 'C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2';
const incoming = path.join(root, 'incoming-assets');
const smallDir = path.join(incoming, 'q-small');
const fs = await import('node:fs/promises');
await fs.mkdir(smallDir, { recursive: true });

const jobs = [
  { input: path.join(incoming, 'q-avatar-t.png'), name: 'q-avatar' },
  { input: path.join(incoming, 'q-body-t.png'), name: 'q-body' },
];

for (const job of jobs) {
  const small = path.join(smallDir, `${job.name}-512.png`);
  await sharp(job.input).resize(512, 512, { fit: 'fill' }).png().toFile(small);
  const output = path.join(incoming, `${job.name}-cutout.png`);
  const result = await semanticCutout({ input: small, output, backend: 'auto', subjectKind: 'illustration' });
  console.log(JSON.stringify({ name: job.name, output, backend: result.backend }));
}
console.log('CUTOUT_DONE');
