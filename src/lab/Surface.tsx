import React, { forwardRef, useRef, useImperativeHandle } from 'react';
import { WebView } from 'react-native-webview';
import html from '../generated/scene';
import type { Command } from './protocol';

export type Handle = { send: (message: Command) => void };
export type Props = { onNotice:(data:string)=>void; onFailure:()=>void };
const source = { html };
const Surface = forwardRef<Handle, Props>(({onNotice,onFailure}, ref)=>{
  const web = useRef<WebView<object>>(null);
  useImperativeHandle(ref,()=>({send(message) { web.current?.postMessage(JSON.stringify(message)); }}),[]);
  return <WebView<object> ref={web}
    style={{flex:1,backgroundColor:'#88cafa'}}
    source={source}
    originWhitelist={['*']}
    onShouldStartLoadWithRequest={req=>req.url==='about:blank'}
    onMessage={e=>onNotice(e.nativeEvent.data)}
    onError={onFailure} onRenderProcessGone={onFailure} onContentProcessDidTerminate={onFailure}
    allowsLinkPreview={false} javaScriptCanOpenWindowsAutomatically={false}
    allowFileAccess={false} mixedContentMode="never" incognito
    scrollEnabled={false} bounces={false} setSupportMultipleWindows
    showsVerticalScrollIndicator={false} automaticallyAdjustContentInsets={false}
    contentInsetAdjustmentBehavior="never" />;
});
export default Surface;
