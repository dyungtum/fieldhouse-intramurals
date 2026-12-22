// Single-file interactive demo for a laptop without Wi-Fi. No runtime server.
import {readFileSync,writeFileSync} from 'node:fs';
import {extname} from 'node:path';
const read=file=>readFileSync(file,'utf8');
const uri=(type,bytes)=>'data:'+type+';base64,'+Buffer.from(bytes).toString('base64');
const asset=file=>uri(({'.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.mp4':'video/mp4'})[extname(file)],readFileSync('assets/'+file));
let html=read('assets/demo.html').replace(/<link rel="stylesheet" href="\/assets\/([^"]+)">/g,(_,file)=>{
  const css=read('assets/'+file).replace(/url\(["']?([-\w./]+)["']?\)/g,(_,path)=>
    path.startsWith('fonts/')||path==='arena.webp'&&file==='live-tracker.css'?'url('+asset(path)+')':'none');
  return '<style>'+css+'</style>';
}).replaceAll('/assets/mark.svg',asset('mark.svg'));

const scripts={};
for(const file of ['identity','scoring','three','replay-scene','replay-track','replay-video','replays','court','demo-game','live-tracker','demo']){
  let src=read('src/'+file+'.js').replaceAll('/assets/mark.svg',asset('mark.svg'));
  if(file==='identity'){
    src=src.replaceAll('./assets/${club}.svg','${embedded[club]}');
    src='const embedded='+JSON.stringify({bolt:asset('bolt.svg'),summit:asset('summit.svg')})+';\n'+src;
  }
  src=src.replace(/from '\.\/([-\w]+)\.js'/g,(_,target)=>"from '"+scripts[target]+"'");
  src=src.replace("import('./replay-video.js')",()=> "import('"+scripts['replay-video']+"')");
  scripts[file]=uri('text/javascript',src);
}
html=html.replace('/src/demo.js',scripts.demo).replace('</body>','<!--\n'+
  ['inter-OFL.txt','OFL.txt','../three-LICENSE.txt'].map(f=>read('assets/fonts/'+f)).join('\n')+'\n--></body>');
writeFileSync(process.argv[2]||'../Fieldhouse-Demo.html',html);
