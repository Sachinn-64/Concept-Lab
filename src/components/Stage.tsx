import React,{memo,useCallback,useEffect,useRef,useState} from 'react';
import {ActivityIndicator,AppState,StyleSheet,View} from 'react-native';
import {ChevronDown,Maximize,Minimize,RotateCcw,Pause,Play,Check} from './icons';
import Svg,{Circle,Path} from 'react-native-svg';
import Surface,{type Handle} from '../lab/Surface';
import {calculate,planets,type Planet,type Setup} from '../lab/model';
import {parseNotice} from '../lab/protocol';
import {Button,C,Enter,T,Tap,card,row} from './ui';
import {Slider} from './Slider';

export function World({planet}:{planet:Planet}){
  return <Svg width={21} height={21} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="11" fill={{earth:'#3382ef',moon:'#adb5d0',mars:'#ed7750'}[planet]}/>
    {planet==='earth'?<Path fill="#6cdb8f" d="M2 8L6 3L12 1L11 5L8 6L7 9L9 11L13 12L15 15L12 18L10 22L8 17L7 14L4 12ZM16 2L20 5L22 9L20 11L18 9L15 9L14 6Z"/>:
      <Path d="M4 11A4 4 0 1 0 12 11A4 4 0 1 0 4 11M14 16A3 3 0 1 0 20 16A3 3 0 1 0 14 16M14 6A2 2 0 1 0 18 6A2 2 0 1 0 14 6" fill="#4b304136"/>}
    <Path d="M3 18Q19 24 20 5A10.8 10.8 0 0 1 3 18" fill="#19094925"/>
  </Svg>;
}
type Controls = { setup:Setup; playing:boolean; speed:number; active:boolean };
type StageProps = {
  setup:Setup; height:number; compact:boolean; expanded:boolean; expand:()=>void;
  planet:()=>void; visible:boolean; version:number; playing:boolean; play:(v:boolean)=>void;
};
type ProgressHandle= {update:(value:number)=>void};
const Timeline = React.forwardRef<ProgressHandle,{seek:(n:number)=>void;period:number;compact:boolean}>(({seek,period,compact},ref)=>{
  const [pos,setPos]=useState(.295);
  React.useImperativeHandle(ref,()=>({update:setPos}),[]);
  return <View style={{...row,flex:1,gap:compact?10:21}}>
    <Slider compact label="Simulation time" min={0} max={1} value={pos} step={.0001} onChange={n=>{setPos(n);seek(n);}}/>
    <T size={compact?12:13} weight="bold" style={{fontVariant:['tabular-nums'],minWidth:compact?41:94,textAlign:'center'}}>
      {(period*pos).toFixed(2)}{compact?' s':<T size={13} color={C.muted}> / {period.toFixed(2)} s</T>}
    </T>
  </View>;
});
const StableSurface=memo(Surface);
const speeds=[.25,.5,1,2];
const overlay = {height:38,backgroundColor:'#fffffff0',borderRadius:11,boxShadow:'0 2px 5px #14316514'} as const;

export function Stage({setup,compact,height,expanded,expand,planet,visible,version,playing,play}:StageProps) {
  const [rate,setRate]=useState(1),[rates,setRates]=useState(false);
  const [generation,reload]=useState(0);
  const [status,setStatus]=useState<'loading'|'ready'|'failed'>('loading');
  const [foreground,setForeground]=useState(AppState.currentState!=='background');
  const host = useRef<Handle>(null),timeline=useRef<ProgressHandle>(null);
  const state=useRef<Controls>({setup,playing,speed:rate,active:visible&&foreground});
  const position=useRef(.295);
  const previousVersion=useRef(version);
  const ready=useRef(false);
  const failed=useCallback(()=>{ready.current=false; setStatus('failed');},[]);
  const notice=useCallback((data:string)=>{
    const msg=parseNotice(data);
    if(msg?.type==='ready'&&!ready.current){
      ready.current=true;
      host.current?.send({type:'seek',fraction:position.current});
      host.current?.send({type:'configure',...state.current});
      setStatus('ready');
    } else if(msg?.type==='progress'){
      position.current=msg.fraction;
      timeline.current?.update(msg.fraction);
    }
  },[]);
  useEffect(()=>{
    const sub=AppState.addEventListener('change',v=>setForeground(v==='active'));
    return ()=>sub.remove();
  },[]);
  useEffect(()=>{
    if(status!=='loading')return;
    const id=setTimeout(()=>{if(!ready.current) failed();},8000);
    return ()=>clearTimeout(id);
  },[status,failed]);
  useEffect(()=>{
    state.current={setup,playing,speed:rate,active:visible&&foreground};
    if(previousVersion.current!==version){
      previousVersion.current=version;position.current=0;
      host.current?.send({type:'seek',fraction:0});setRates(false);
    }
    if(!ready.current)return;
    // Rapid slider input is coalesced. Only the latest configuration crosses the bridge.
    const id=requestAnimationFrame(()=>host.current?.send({type:'configure',...state.current}));
    return ()=>cancelAnimationFrame(id);
  },[setup,playing,rate,visible,foreground,version]);
  const seek=(fraction:number)=>{position.current=fraction;host.current?.send({type:'seek',fraction});};
  return <View style={[card,{overflow:'hidden',borderRadius:compact?16:21}]}>
    <View style={{height,backgroundColor:'#89c7ff'}}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <StableSurface ref={host} key={generation} onNotice={notice} onFailure={failed}/>
      </View>
      {status!=='ready'&&<View style={[StyleSheet.absoluteFill,{backgroundColor:'#e2eeff',justifyContent:'center',alignItems:'center',gap:10}]}>
        {status==='loading'?<ActivityIndicator color={C.blue}/>:<>
          <T>Simulation interrupted</T><Button label="Reload scene" onPress={()=>{setStatus('loading');reload(generation+1);}}/>
        </>}
      </View>}
      <View pointerEvents="box-none" style={{...row,justifyContent:'space-between',padding:compact?12:18}}>
        <Tap label="Change environment" onPress={planet} style={{...overlay,paddingHorizontal:11,gap:6,height:compact?34:38}}>
          <World planet={setup.planet}/><T size={13} weight="bold">{planets[setup.planet].title}</T>
          <ChevronDown size={15} color={C.ink} strokeWidth={2.4}/>
        </Tap>
        <Tap label={expanded?'Exit expanded view':'Expand simulation'} onPress={expand} style={{...overlay,width:compact?34:38,height:compact?34:38}}>
          {expanded?<Minimize size={18} color={C.ink}/>:<Maximize size={18} color={C.ink}/>}
        </Tap>
      </View>
    </View>
    <View style={{...row,gap:compact?10:18,height:compact?66:80,paddingHorizontal:compact?13:22}}>
      <Tap label={playing?'Pause':'Play'} onPress={()=>play(!playing)} hover="#383ccc" style={{width:compact?39:46,height:compact?39:46,borderRadius:24,backgroundColor:C.blue}}>
        {playing?<Pause color="white" fill="white" size={19} strokeWidth={2.3}/>:<Play fill="white" color="white" size={19} style={{marginLeft:3}}/>}
      </Tap>
      <Tap label="Restart" onPress={()=>{seek(0);play(true);}} style={{width:compact?26:32,height:38}} hover={C.bg}>
        <RotateCcw color={C.ink} size={20} strokeWidth={2.25}/>
      </Tap>
      <Timeline ref={timeline} period={calculate(setup).period} compact={compact} seek={n=>{play(false);seek(n);}}/>
      <Tap label="Playback speed" onPress={()=>setRates(!rates)} style={{gap:4,paddingHorizontal:compact?7:11,height:34,borderRadius:10,backgroundColor:C.bg}}>
        <T weight="bold" size={13}>{rate}×</T><ChevronDown color={C.ink} size={14}/>
      </Tap>
    </View>
    {rates&&<>
      <Tap label="Dismiss speed menu" onPress={()=>setRates(false)} style={StyleSheet.absoluteFill}>{null}</Tap>
      <Enter style={[card,{position:'absolute',right:14,bottom:compact?55:62,borderRadius:14,padding:5,width:106}]}>
        {speeds.map(speed=><Tap label={speed+'×'} key={speed} onPress={()=>{setRate(speed);setRates(false);}}
          hover={C.bg} style={{height:36,paddingHorizontal:11,justifyContent:'space-between',backgroundColor:speed===rate?C.soft:'white'}}>
          <T color={speed===rate?C.blue:C.ink}>{speed}×</T>{speed===rate&&<Check size={15} color={C.blue}/>}
        </Tap>)}
      </Enter>
    </>}
  </View>;
}
