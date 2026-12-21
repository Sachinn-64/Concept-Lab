import {makeServer} from './server.mjs';
const port=Number(process.env.PORT||3000);
const server=makeServer(process.env.DB_FILE||'notebook.sqlite',process.argv.includes('--web')?'dist':null);
server.listen(port,'0.0.0.0',()=>console.log('Concept Lab listening on port '+port));
