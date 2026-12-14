const fs = require('node:fs');
const p = JSON.parse(fs.readFileSync('C:\\Users\\zjl\\Doubao\\chats\\2026-10-15\\new-chat\\xiaobao-pet-v2\\package.json', 'utf8'));
console.log(JSON.stringify(p.scripts, null, 1));
console.log('name:', p.name, 'version:', p.version);
