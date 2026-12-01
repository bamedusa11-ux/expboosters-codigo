// Une src/template.xml + includes en un solo XML para Blogger.
const fs = require('fs');
const out = 'dist/EXPBOOSTERS_WEB_GIF_2.xml';
const read = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
const xml = read('src/template.xml').replace(/^\{\{include (.+?)\}\}$/gm,
  (_, p) => read('src/' + p));
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(out, xml.replace(/\n/g, '\r\n')); // Blogger original usa CRLF
console.log('OK ->', out, xml.length, 'chars');
