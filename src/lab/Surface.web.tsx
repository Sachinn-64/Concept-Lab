import React, {forwardRef, useRef, useImperativeHandle, useLayoutEffect} from 'react';
import html from '../generated/scene';
import type { Handle, Props } from './Surface';

const Surface = forwardRef<Handle, Props>(({onNotice,onFailure},ref)=>{
  const iframe=useRef<HTMLIFrameElement>(null);
  useImperativeHandle(ref,()=>({send(message){
    // A sandboxed srcdoc has an opaque origin. Only send to this frame.
    iframe.current?.contentWindow?.postMessage(JSON.stringify(message),'*');
  }}),[]);
  useLayoutEffect(()=>{
    const receive = (e:MessageEvent)=>{
      if (e.source === iframe.current?.contentWindow && e.origin==='null') onNotice(e.data);
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[onNotice]);
  return <iframe title="Physics simulation" sandbox="allow-scripts" onError={onFailure} ref={iframe}
    style={{border:0,width:'100%',height:'100%',pointerEvents:'none',display:'block'}} srcDoc={html}
    onLoad={()=>iframe.current?.contentWindow?.postMessage('connect','*')}/>;
});
export default Surface;
