// Native executable-free production build. Useful in restricted build environments.
import { build } from 'esbuild-wasm';
import { mkdir, rm, writeFile, copyFile } from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist/assets',{recursive:true});
await copyFile('public/theme-init.js','dist/theme-init.js');
await copyFile('public/locale-init.js','dist/locale-init.js');
await build({entryPoints:['src/main.jsx'],bundle:true,outfile:'dist/assets/app.js',minify:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"','import.meta.env.MODE':'"production"','import.meta.env.PAGES_RECORDS_ENDPOINT':'""'},target:['es2022'],loader:{'.svg':'dataurl'},legalComments:'eof'});
await writeFile('dist/index.html','<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#ffffff"><title>RECORD ARCHIVE</title><script src="/theme-init.js"></script><script src="/locale-init.js"></script><link rel="stylesheet" href="/assets/app.css"></head><body><div id="root"></div><script type="module" src="/assets/app.js"></script></body></html>');
console.log('Portable React production build complete.');
process.exit(0);
