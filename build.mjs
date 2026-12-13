import {build} from 'esbuild';
await build({entryPoints:['src/extension.ts'],outfile:'out/extension.js',bundle:true,platform:'node',external:['vscode'],format:'cjs',minify:true});
await build({entryPoints:['src/webview/main.ts'],outfile:'out/game.js',bundle:true,platform:'browser',format:'iife',minify:true,legalComments:'eof'});
