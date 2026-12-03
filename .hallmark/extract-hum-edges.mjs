import {readFileSync,writeFileSync} from 'node:fs';
const source=readFileSync('.hallmark/hum-paper.css','utf8');
const names=['tear-far-1','tear-far-1f','tear-far-2','tear-far-2f','tear-soil-1','tear-soil-1f','tear-soil-2','tear-soil-2f','tear-soil-3','tear-soil-3f'];
const declarations=names.map(name=>{const value=source.match(new RegExp('--'+name+':\\s*([^;]+);'))?.[1];if(!value)throw new Error('Missing Hum edge '+name);return `  --hum-${name}: ${value};`;});
writeFileSync('app/hum-edges.css','/* Hum: seeded torn-paper geometry from the user-selected live theme. */\n:root {\n'+declarations.join('\n')+'\n}\n');
console.log('Extracted ten actual Hum paper-edge tokens.');
