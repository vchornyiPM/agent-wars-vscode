// Standalone web build: web/ holds a static page (index.html + shim.js + game.js) for any HTTPS host, e.g. GitHub Pages.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'fs';
mkdirSync('web',{recursive:true});
const html=readFileSync('src/webview/index.html','utf8')
 .replace("script-src 'nonce-__NONCE__'","script-src 'self'").replace('img-src __SOURCE__ data:',"img-src 'self' data:")
 .replace('<title>','<link rel="icon" href="icon.png"><meta name="description" content="Agent Wars: Codex vs Claude Code. An unofficial, non-commercial fan-made artillery game."><title>')
 .replace('<script nonce="__NONCE__" src="__GAME__"></script>','<script src="shim.js"></script><script src="game.js"></script>');
for(const p of ['__NONCE__','__GAME__','__SOURCE__'])if(html.includes(p))throw new Error('placeholder left: '+p);
writeFileSync('web/index.html',html);
copyFileSync('web-shell/shim.js','web/shim.js');copyFileSync('out/game.js','web/game.js');copyFileSync('media/icon.png','web/icon.png');
console.log('web/ ready');
