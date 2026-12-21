import {useCallback,useEffect,useRef,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AppState,Platform} from 'react-native';
import Constants from 'expo-constants';
import {getRandomValues} from 'expo-crypto';
import {isSnapshot, type Setup, type Snapshot} from '../lab/model';
import {acknowledge,add,batchFor,discard,validStore,type Store} from './store';

const STORAGE_KEY='concept-lab.notebook.v1';
const randomKey=(length:number)=>Array.from(getRandomValues(new Uint8Array(length)),v=>v.toString(16).padStart(2,'0')).join('');
function endpoint(){
  if (Platform.OS==='web' && (location.protocol==='file:' || document.documentElement.hasAttribute('data-offline'))) return null;
  const url = process.env.EXPO_PUBLIC_API_URL;
  if(url)return url.replace(/\/$/,'')+'/api/sync';
  if(Platform.OS==='web')return location.port==='8090'?'http://'+location.hostname+':3000/api/sync':'/api/sync';
  const host=Constants.expoConfig?.hostUri?.split(':')[0];
  if(__DEV__ && host && /^(localhost|[0-9.]+)$/.test(host))return 'http://'+host+':3000/api/sync';
  return null;
}
type Status='Loading'|'Local only'|'Offline'|'Syncing'|'Synced'|'Storage error'|'Sync error';
export function useNotebook(){
  const [store,setStore]=useState<Store|null>(null);
  const [status,setStatus]=useState<Status>('Loading');
  const [attempt,retry]=useState(0);
  const attempts=useRef(0);
  const [persisted,setPersisted]=useState<Store|null>(null);
  const writes=useRef(Promise.resolve());
  useEffect(()=>{
    let live=true;
    AsyncStorage.getItem(STORAGE_KEY).then(raw=>{
      const data:Store=raw?JSON.parse(raw):{key:randomKey(32),entries:[],pending:[],removed:[],local:false};
      if(!validStore(data))throw Error('Bad data');
      if(live)setStore(data);
    }).catch(()=>{if(live)setStatus('Storage error');});
    const sub=AppState.addEventListener('change',s=>{if(s==='active')retry(n=>n+1);});
    const online=()=>retry(n=>n+1);
    if(Platform.OS==='web')window.addEventListener('online',online);
    return ()=>{live=false;sub.remove();if(Platform.OS==='web')window.removeEventListener('online',online);};
  },[]);
  useEffect(()=>{
    if(!store)return;
    let live=true;
    writes.current=writes.current.then(()=>AsyncStorage.setItem(STORAGE_KEY,JSON.stringify(store)))
      .then(()=>{if(live)setPersisted(store);})
      .catch(()=>{if(live)setStatus('Storage error');});
    return ()=>{live=false;};
  },[store]);
  const checked=useRef<Store|null>(null);
  useEffect(()=>{
    if(!persisted||store!==persisted)return;
    const url=endpoint();
    if(persisted.local||!url){setStatus('Local only');return;}
    if(checked.current===persisted){setStatus('Synced');return;}
    const controller=new AbortController();
    let live=true;
    let next:ReturnType<typeof setTimeout>;
    const timeout=setTimeout(()=>controller.abort(),4800);
    setStatus('Syncing');
    const batch=batchFor(persisted);
    async function request(endpointUrl:string, data:Store){
      const res=await fetch(endpointUrl,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.key},
        body:JSON.stringify(batch),signal:controller.signal});
      if(!res.ok)throw Error('server');
      const response=await res.json();
      if(!Array.isArray(response?.entries)||!response.entries.every(isSnapshot))throw Error('server');
      if(!live)return;
      attempts.current=0;
      setStore(current=>{
        if(!current)return current;
        const result=acknowledge(current,batch,response.entries);
        if(!result.pending.length&&!result.removed.length)checked.current=result;
        return result;
      });
    }
    request(url,persisted).catch(e=>{
      if(!live)return;
      setStatus(e?.message==='server'?'Sync error':'Offline');
      const delay=Math.min(60000,2500*2**attempts.current++);
      next=setTimeout(()=>retry(n=>n+1),delay);
    }).finally(()=>clearTimeout(timeout));
    return ()=>{live=false;clearTimeout(timeout);clearTimeout(next);controller.abort();};
  },[store,persisted,attempt]);
  const sync=useCallback(()=>{checked.current=null;attempts.current=0;retry(n=>n+1);},[]);
  function save(name:string,setup:Setup){
    if(!store || store.entries.length>=200 || status==='Storage error')return false;
    const entry:Snapshot={id:randomKey(18),name:name.trim(),created:Date.now(),setup};
    if(!isSnapshot(entry))return false;
    setStore(s=>s?add(s,entry):s);
    return true;
  }
  return {status,store,save,sync,available:!!endpoint(),
    dirty:(store?.pending.length??0)+(store?.removed.length??0),
    remove:(id:string)=>setStore(s=>s?discard(s,id):s),
    toggleLocal:()=>setStore(s=>s?{...s,local:!s.local}:s)};
}
