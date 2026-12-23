import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {dirname,join,normalize} from 'node:path';

const root=new URL('../',import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1');
const read=file=>readFileSync(join(root,decodeURIComponent(file)),'utf8');
const listed=new Set([...read('sw.js').match(/const shell = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]));

test('the offline shell holds every file the static app loads', () => {
  const page=read('index.html');
  const queue=[...page.matchAll(/<(?:script|link)[^>]+(?:src|href)="\.\/([^"]+)"/g)].map(m=>m[1]);
  const seen=new Set();
  while(queue.length){
    const file=queue.pop();
    if(seen.has(file))continue;
    seen.add(file);
    if(!file.startsWith('src/'))continue;
    for(const [,a,b] of read(file).matchAll(/(?:from\s*|import\s*)'(\.\/[^']+)'|import\('(\.\/[^']+)'\)/g))
      queue.push(normalize(join(dirname(file),a||b)).replaceAll('\\','/'));
  }
  // Only the hosted server reads this one, and it needs a connection anyway.
  seen.delete('src/hosted-store.js');
  assert.deepEqual([...seen].filter(file=>!listed.has(file)),[]);
  assert.ok(seen.has('src/replay-scene.js'));
  assert.deepEqual([...listed].filter(file=>!existsSync(join(root,file))),[]);
});
