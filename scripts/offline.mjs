import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';

const files = resolve('dist');
let html=readFileSync(files+'/index.html','utf8').replace('<html ', '<html data-offline ');
const external=/<script src="(\/_expo\/[^"]+\.js)" defer><\/script>/;
const [,src]=html.match(external);
let script=readFileSync(files+src,'utf8');
script=script.replace(/"((?:\/assets\/)[^"]+\.ttf)"/g,(_,path)=>
  '"data:font/ttf;base64,'+readFileSync(files+path).toString('base64')+'"');
const favicon=readFileSync(files+'/mark.png').toString('base64');
html=html.replace('/favicon.ico','data:image/png;base64,'+favicon);
html=html.replace(external,()=>'<script defer src="data:text/javascript;base64,'+Buffer.from(script).toString('base64')+'"></script>');
const licenses=['@expo-google-fonts/plus-jakarta-sans/LICENSE_FONT','react/LICENSE','react-dom/LICENSE',
  'react-native-web/LICENSE','lucide-react-native/LICENSE','react-native-svg/LICENSE',
  '@react-native-async-storage/async-storage/LICENSE','expo/LICENSE'];
for (const path of licenses){
  const license=readFileSync('node_modules/'+path,'utf8');
  html=html.replace('</body>',()=>'<script type="text/plain">'+path+'\n'+license+'</script>\n</body>');
}
mkdirSync('artifacts',{recursive:true});
writeFileSync('artifacts/Concept-Lab-offline.html',html);
