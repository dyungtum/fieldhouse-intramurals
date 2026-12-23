// Single-file interactive demo for a laptop without Wi-Fi. No runtime server.
import {readFileSync,writeFileSync} from 'node:fs';
import {extname} from 'node:path';
const read=file=>readFileSync(file,'utf8');
const uri=(type,bytes)=>'data:'+type+';base64,'+Buffer.from(bytes).toString('base64');
const asset=file=>uri(({'.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.mp4':'video/mp4'})[extname(file)],readFileSync('assets/'+file));
let html=read('assets/demo.html').replace(/<link rel="stylesheet" href="\.\.\/assets\/([^"]+)">/g,(_,file)=>{
  const css=read('assets/'+file).replace(/url\(["']?([-\w./]+)["']?\)/g,(_,path)=>
    path.startsWith('fonts/')||path==='arena.webp'&&file==='live-tracker.css'?'url('+asset(path)+')':'none');
  return '<style>'+css+'</style>';
}).replaceAll('../assets/mark.svg',asset('mark.svg'));

// Each module is embedded once. An import map resolves the names between them.
const modules={},queue=['demo'];
while(queue.length){
  const file=queue.pop();
  if(modules[file])continue;
  let src=read('src/'+file+'.js').replaceAll("new URL('../assets/mark.svg',import.meta.url).href","'"+asset('mark.svg')+"'");
  if(file==='identity'){
    if(!src.includes('./assets/${club}.svg'))throw Error('Team art hook moved');
    src='const embedded='+JSON.stringify({bolt:asset('bolt.svg'),summit:asset('summit.svg')})+';\n'+
      src.replace('`./assets/${club}.svg`','embedded[club]');
  }
  src=src.replace(/(from |import\()'\.\/([-\w]+)\.js'/g,(_,how,target)=>{queue.push(target);return how+"'fieldhouse/"+target+"'"});
  modules[file]=uri('text/javascript',src);
}
const map=JSON.stringify({imports:Object.fromEntries(Object.entries(modules).map(([file,src])=>['fieldhouse/'+file,src]))});
html=html.replace('<script type="module" src="../src/demo.js"></script>',()=>`<script type="importmap">${map}</script>\n<script type="module">import 'fieldhouse/demo'</script>`)
  .replace('</body>',()=>'<!--\n'+['inter-OFL.txt','OFL.txt','../three-LICENSE.txt'].map(f=>read('assets/fonts/'+f)).join('\n')+'\n--></body>');
if(/(?:src|href)="\.\.\//.test(html))throw Error('The demo still points at a file outside the page');
writeFileSync(process.argv[2]||'../Fieldhouse-Demo.html',html);
