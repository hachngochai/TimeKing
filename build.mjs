import {readFileSync, writeFileSync} from 'node:fs';
const source = path => readFileSync(new URL('src/'+path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const scripts=['data','campus','planner','scan','icons','view','import','fix','studio','routes','actions'];
const code=scripts.map(file=>source(file+'.js')).join('\n');
const page=source('shell.html').replace('/*STYLE*/',()=>source('style.css')+'\n'+source('studio.css')).replace('/*CODE*/',()=>code);
if(process.argv.includes('--check')) {
  if(page!==readFileSync(new URL('index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n'))throw Error('Run node build.mjs to refresh index.html');
} else writeFileSync(new URL('index.html',import.meta.url),page);
console.log('TimeKing · '+page.length+' characters');
