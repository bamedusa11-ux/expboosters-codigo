// Une src/template.xml + includes en un solo XML para Blogger.
const fs = require('fs');
const out = 'dist/EXPBOOSTERS_WEB_GIF_2.xml';
const tpl = fs.readFileSync('src/template.xml', 'utf8').replace(/
/g, '
').replace(/\n$/, '');
const xml = tpl.replace(/^\{\{include (.+?)\}\}$/gm,
  (_, p) => fs.readFileSync('src/' + p, 'utf8').replace(/
/g, '
').replace(/\n$/, ''));
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(out, xml.replace(/\n/g, '\r\n')); // Blogger original usa CRLF
console.log('OK ->', out, xml.length, 'chars');
