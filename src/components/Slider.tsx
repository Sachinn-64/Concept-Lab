import React,{useRef, useState} from 'react';
import {Platform,View,type GestureResponderEvent} from 'react-native';
import { C } from './ui';

type Props = {
  label:string; min:number; max:number; step:number; value:number;
  onChange:(n:number)=>void; compact?:boolean;
};
export function Slider({label,min,max,value,step,onChange,compact}:Props){
  const [drag,setDrag]=useState(false);
  const width=useRef(0);
  const fraction=Math.max(0,Math.min(1,(value-min)/(max-min)));
  const size=compact?14:20;
  const set=(n:number)=>onChange(Math.max(min, Math.min(max, Number((Math.round((n-min)/step)*step+min).toFixed(4)))));
  function update(e:GestureResponderEvent) {
    if (width.current) set(min+(max-min)*e.nativeEvent.locationX/width.current);
  }
  const handlers = Platform.OS==='web'?{}:{
    accessible:true,accessibilityRole:'adjustable' as const,accessibilityLabel:label,
    accessibilityValue:{min,max,now:value},
    accessibilityActions:[{name:'increment'},{name:'decrement'}],
    onAccessibilityAction:(e:{nativeEvent:{actionName:string}})=>set(value+(e.nativeEvent.actionName==='increment'?step:-step)),
    onStartShouldSetResponder:()=>true, onResponderGrant:(e:GestureResponderEvent)=>{setDrag(true);update(e);},
    onResponderMove:update,onResponderRelease:()=>setDrag(false),onResponderTerminate:()=>setDrag(false),
    onResponderTerminationRequest:()=>false
  };
  return <View {...handlers} onLayout={e=>{width.current=e.nativeEvent.layout.width;}}
    style={{height:compact?38:36,justifyContent:'center',flexShrink:compact?1:0,flexGrow:compact?1:0}}>
    <View pointerEvents="none" style={{height:compact?5:6,borderRadius:5,backgroundColor:C.track}}>
      <View style={{borderRadius:5,backgroundColor:C.blue,width:`${fraction*100}%`,height:'100%'}}/>
      <View style={{position:'absolute',left:`${fraction*100}%`,marginLeft:-size/2,top:((compact?5:6)-size)/2,width:size,height:size,
        borderRadius:12,borderWidth:compact?2:3,borderColor:compact?'white':C.blue,backgroundColor:compact?C.blue:'white',
        transform:[{scale:drag?1.14:1}],boxShadow:'0 1px 4px rgba(40,42,142,.25)'}}/>
    </View>
    {Platform.OS==='web'&&<input type="range" aria-label={label} min={min} max={max} step={step} value={value}
      onChange={e=>set(Number(e.currentTarget.value))} onFocus={()=>setDrag(true)} onBlur={()=>setDrag(false)}
      style={{position:'absolute',top:0,left:-7,width:'calc(100% + 14px)',height:'100%',margin:0,cursor:'pointer',opacity:0}}/>}
  </View>;
}
