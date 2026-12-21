import React, {useEffect, useRef, useState} from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type TextProps, type StyleProp, type ViewStyle } from 'react-native';
import { X } from './icons';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Ellipse } from 'react-native-svg';

export const C = {
  ink:'#161c32', muted:'#677086', faint:'#8790a3', line:'#e2e6ef', track:'#e8ebf3', bg:'#f6f7fb',
  blue:'#5052ed', soft:'#eeeeff', white:'#fff', green:'#15855c', red:'#cc4238',
};
export const row = { flexDirection: 'row', alignItems:'center' } as const;
export const between = { ...row, justifyContent:'space-between' } as const;
export const card: ViewStyle = {backgroundColor:'white', borderWidth:1,borderColor:C.line,borderRadius:20,boxShadow:'0 3px 6px rgba(26,41,80,0.035)'};
type Weight = 'medium'|'semi'|'bold'|'heavy';
export function T({size=14,weight='semi',color=C.ink,style,...props}:TextProps & {size?:number;weight?:Weight;color?:string}){
  return <Text {...props} style={[{color,fontFamily:weight,fontSize:size,letterSpacing:-size*(size>23?.036:.012),lineHeight:Math.ceil(size*1.38)},style]}/>;
}
export function Logo(){
  return <View style={{...row,gap:9}}>
    <Svg width={36} height={36} viewBox="0 0 40 40">
      {[0,60,120].map(a=><Ellipse key={a} cx={20} cy={20} rx={18} ry={7.5} rotation={a} origin="20,20" stroke={C.blue} strokeWidth={2.5} fill="none"/>)}
      <Circle cx={20} cy={20} r={3.7} fill={C.blue}/>
    </Svg>
    <T size={22} weight="heavy" style={{letterSpacing:-1}}>Concept Lab</T>
  </View>;
}
export function haptic(){ if(Platform.OS!=='web') void Haptics.selectionAsync().catch(()=>{}); }
type TapProps = {
  label: string; onPress:()=>void; children:React.ReactNode; style?:StyleProp<ViewStyle>;
  disabled?:boolean; hover?:string; hitSlop?:number; checked?:boolean;
};
export function Tap({label,onPress,children,style,disabled,hover,hitSlop=2,checked}:TapProps){
  const [over,setOver]=useState(false);
  return <Pressable accessibilityRole={checked===undefined?'button':'switch'} accessibilityLabel={label}
    accessibilityState={{disabled:!!disabled,checked}} disabled={disabled} hitSlop={hitSlop}
    onHoverIn={()=>setOver(true)} onHoverOut={()=>setOver(false)}
    onPress={()=>{haptic();onPress();}}
    style={({pressed})=>[{...row,justifyContent:'center',gap:8,borderRadius:12},style,
      over&&hover?{backgroundColor:hover}:null,disabled&&{opacity:.45},
      pressed&&{opacity:.84,transform:[{scale:.97}]}]}>{children}</Pressable>;
}
export function Button({label,onPress,icon,primary,small,style,disabled}:{
  label:string;onPress:()=>void;icon?:React.ReactNode;primary?:boolean;small?:boolean;
  style?:StyleProp<ViewStyle>;disabled?:boolean;
}){
  return <Tap label={label} onPress={onPress} disabled={disabled}
    hover={primary?'#3f42da':'#f3f5ff'}
    style={[{height:small?42:46,paddingHorizontal:small?12:18,backgroundColor:primary?C.blue:'white',
      borderColor:primary?C.blue:'#dce0ea',borderWidth:1,boxShadow:primary?'0 3px 7px rgba(76,77,232,.19)':'0 2px 4px rgba(26,41,80,.04)'},style]}>
      {icon}{!small&&<T color={primary?'white':C.ink} weight="bold">{label}</T>}
  </Tap>;
}
export function Enter({children,style}: {children:React.ReactNode;style?:StyleProp<ViewStyle>}) {
  const value=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    Animated.timing(value,{toValue:1,duration:290,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'}).start();
  },[value]);
  return <Animated.View style={[style,{opacity:value,transform:[{translateY:value.interpolate({inputRange:[0,1],outputRange:[12,0]})}]}]}>{children}</Animated.View>;
}
export function Sheet({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}) {
  const {height,width}=useWindowDimensions();
  return <Modal animationType="fade" transparent onRequestClose={close} statusBarTranslucent>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
      style={{flex:1,backgroundColor:'rgba(13,20,43,.40)',alignItems:'center',justifyContent:'center',padding:16}}>
      <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill}/>
      <Enter style={{width:'100%',maxWidth:470,maxHeight:height-90,borderRadius:24,backgroundColor:'white',overflow:'hidden'}}>
        <View style={{...between,padding:width<450?18:24,paddingBottom:14}}>
          <T size={21} weight="heavy" style={{flex:1}}>{title}</T>
          <Tap label="Close" onPress={close} hover={C.track} style={{backgroundColor:C.bg,width:34,height:34,borderRadius:18}}><X size={18} color={C.ink}/></Tap>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:13,padding:width<450?18:24,paddingTop:5}}>
          {children}
        </ScrollView>
      </Enter>
    </KeyboardAvoidingView>
  </Modal>;
}
export function Toggle({value}:{value:boolean}) {
  const anim=useRef(new Animated.Value(+value)).current;
  useEffect(()=>{
    Animated.timing(anim,{toValue:+value,duration:165,useNativeDriver:Platform.OS!=='web'}).start();
  },[value,anim]);
  return <View style={{width:40,height:23,borderRadius:13,padding:3,backgroundColor:value?C.blue:'#cfd5e0'}}>
    <Animated.View style={{backgroundColor:'white',width:17,height:17,borderRadius:10,boxShadow:'0 1px 3px #18255022',transform:[{translateX:Animated.multiply(anim,17)}]}}/>
  </View>;
}
