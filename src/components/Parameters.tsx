import React from 'react';
import {View} from 'react-native';
import {ArrowDownToLine,Orbit,Timer,ArrowLeftRight,MoveVertical,Gauge,Activity,Zap,SlidersHorizontal,RotateCcw,TriangleRight,Weight,Ruler,Grid3x3,MoveUpRight,Spline} from './icons';
import {calculate,labs,type Setup,type Vars} from '../lab/model';
import {C,T,Tap,Toggle,row,between,card} from './ui';
import {Slider} from './Slider';

const metrics={
  projectile:[ArrowLeftRight,MoveVertical,Timer],
  pendulum:[Timer,Gauge,MoveVertical],
  spring:[Timer,Gauge,Zap],
};
const metricColors=[['#eaeaff','#5352ed'],['#e2f8f1','#119d77'],['#fff0df','#ea8120']];
export function Results({setup,compact}:{setup:Setup;compact:boolean}) {
  const {results}=calculate(setup);
  return <View style={{...row,gap:compact?7:15}}>
    {labs[setup.mode].metrics.map(([label,unit],i)=>{
      const Icon=metrics[setup.mode][i], [bg,tint]=metricColors[i];
      return <View key={i} style={[card,{flex:1,borderRadius:compact?14:18,height:compact?88:110,paddingHorizontal:compact?5:16,justifyContent:'center',gap:compact?4:8}]}>
        <View style={{...row,gap:compact?4:8,justifyContent:compact?'center':'flex-start'}}>
          <View style={{width:compact?19:28,height:compact?19:28,borderRadius:compact?6:9,backgroundColor:bg,alignItems:'center',justifyContent:'center'}}>
            <Icon color={tint} size={compact?13:17} strokeWidth={2.4}/>
          </View>
          <T color={C.muted} size={compact?10.5:13} weight="bold" numberOfLines={1}>{label}</T>
        </View>
        <T size={compact?19:26} weight="heavy" numberOfLines={1} adjustsFontSizeToFit style={{textAlign:compact?'center':'left',fontVariant:['tabular-nums']}}>
          {results[i].toFixed(2)} <T color={C.muted} size={compact?12:16}>{unit}</T>
        </T>
      </View>;
    })}
  </View>;
}

const icons={projectile:[TriangleRight,Gauge,ArrowDownToLine],pendulum:[TriangleRight,Ruler,ArrowDownToLine],spring:[Orbit,Activity,Weight]};
export function Parameters({setup,onChange,reset,compact}:{setup:Setup;onChange:(s:Setup)=>void;reset:()=>void;compact:boolean}){
  const fields=labs[setup.mode].fields;
  const toggles = [
    ['path',setup.mode==='projectile'?'Trajectory':'Motion path',Spline],
    ['vectors','Velocity vectors',MoveUpRight],
    ['grid','Grid',Grid3x3],
  ] as const;
  return <View style={[card,{flexGrow:1,padding:compact?19:24,justifyContent:'space-between',gap:compact?15:18}]}>
    <View style={between}>
      <View style={{...row,gap:10}}>
        <SlidersHorizontal color={C.ink} size={20} strokeWidth={2.2}/>
        <T size={19} weight="heavy">Parameters</T>
      </View>
      <Tap label="Reset parameters" onPress={reset} style={{gap:5,paddingVertical:4,paddingHorizontal:5}} hover={C.soft}>
        <RotateCcw size={14} strokeWidth={2.4} color={C.blue}/><T color={C.blue} weight="bold" size={13}>Reset</T>
      </Tap>
    </View>
    {fields.map((field,i)=>{
      const Icon=icons[setup.mode][i];
      const value=setup.values[i];
      return <View key={field.name}>
        <View style={between}>
          <View style={{...row,gap:8}}>
            <Icon size={17} color={C.muted}/><T weight="bold">{field.name}</T>
          </View>
          <View style={{paddingVertical:5,paddingHorizontal:10,backgroundColor:C.soft,borderRadius:8}}>
            <T color={C.blue} size={13} weight="bold" style={{fontVariant:['tabular-nums']}}>{field.step===.01?value.toFixed(2):value}{field.unit==='°'?'':' '}{field.unit}</T>
          </View>
        </View>
        <View style={{paddingHorizontal:6}}>
          <Slider {...field} label={field.name} value={value} onChange={n=>{
            if(n===value) return;
            const values:Vars=[...setup.values]; values[i]=n; onChange({...setup,values});
          }}/>
        </View>
        <View style={{...between,marginTop:-3}}>
          <T color={C.muted} size={12}>{field.min}{field.unit==='°'?'°':''}</T>
          <T color={C.muted} size={12}>{field.max}{field.unit==='°'?'°':''}</T>
        </View>
      </View>;
    })}
    <View style={{borderTopColor:C.line,borderTopWidth:1,paddingTop:compact?15:20,gap:compact?8:13}}>
      <T size={16} weight="heavy" style={{marginBottom:2}}>Display</T>
      {toggles.map(([key,label,Icon])=><Tap key={key} label={label} checked={setup[key]} style={{...between,minHeight:29}} onPress={()=>onChange({...setup,[key]:!setup[key]})}>
        <View style={{...row,gap:9}}><Icon color={C.muted} size={17}/><T>{label}</T></View>
        <Toggle value={setup[key]}/>
      </Tap>)}
    </View>
  </View>;
}
