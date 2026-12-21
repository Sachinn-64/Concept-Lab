import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, BackHandler, Keyboard, Platform, ScrollView, TextInput,
  useWindowDimensions, View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {useFonts} from 'expo-font';
import {PlusJakartaSans_500Medium} from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import {PlusJakartaSans_600SemiBold} from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import {PlusJakartaSans_700Bold} from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import {PlusJakartaSans_800ExtraBold} from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import {
  Activity, ArrowRight, BookOpen, Bookmark, Check, ChevronDown, CircleCheck, CircleHelp,
  CloudCheck, CloudOff, CloudUpload, FlaskConical, Lightbulb, NotebookText,
  Orbit, RefreshCw, Spline, Trash2,
} from './src/components/icons';
import { type Mode,type Planet,type Setup,type Snapshot,initial,labs,planets } from './src/lab/model';
import { useNotebook } from './src/notebook/useNotebook';
import { Button, C, card, Enter, Logo, row, between, Sheet, T, Tap, Toggle } from './src/components/ui';
import { Stage,World } from './src/components/Stage';
import { Parameters,Results } from './src/components/Parameters';

type SheetName='labs'|'planet'|'save'|'theory'|'notebook'|'sync'|'help'|'delete'|null;
const modes=Object.keys(labs) as Mode[];
const icons={projectile:Spline,pendulum:Orbit,spring:Activity};
const itemStyle={...row,padding:14,borderWidth:1,borderColor:C.line,borderRadius:15,gap:12};
const mainWidth=1200;

function Lab(){
  const {width,height}=useWindowDimensions();
  const stacked=width<930, small=width<650, phone=width<550;
  const short=height<800;
  const pad=small?16:width<1150?28:46;
  const contentWidth=Math.min(mainWidth,width-pad*2);
  const rightWidth=Math.max(305,Math.min(365,contentWidth*.307));
  const sceneWidth=stacked?contentWidth:contentWidth-rightWidth-24;
  const [setup,setSetup]=useState<Setup>(()=>initial('projectile'));
  const [expanded,setExpanded]=useState(false);
  const [playing,setPlaying]=useState(true);
  const [version,bump]=useState(0);
  const [sheet,open]=useState<SheetName>(null);
  const [name,setName]=useState('');
  const [toast,setToast]=useState('');
  const [deletion,setDeletion]=useState<Snapshot|null>(null);
  const notebook=useNotebook();
  const {store,status}=notebook;
  const current=labs[setup.mode];
  const local=status==='Local only'||status==='Offline';
  const problem=status==='Storage error'||status==='Sync error';
  const SyncIcon=local||problem?CloudOff:status==='Synced'?CloudCheck:CloudUpload;
  const close=useCallback(()=>{Keyboard.dismiss();open(null);},[]);
  const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
  const toastTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  function inform(text:string){
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current=setTimeout(()=>setToast(''),2400);
  }
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
  useEffect(()=>{
    if(Platform.OS==='web'){
      const shortcut=(e:KeyboardEvent)=>{
        if(e.key==='Escape'){if(sheet)close();else setExpanded(false);}
      };
      window.addEventListener('keydown',shortcut);
      return ()=>window.removeEventListener('keydown',shortcut);
    }
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(expanded){setExpanded(false);return true;}
      return false;
    });
    return ()=>sub.remove();
  },[sheet,expanded,close]);
  function load(state:Setup){
    setSetup(state);bump(v=>v+1);setPlaying(true);close();
    scroll.current?.scrollTo({y:0,animated:true});
  }
  function changeWorld(planet:Planet){
    const values:Setup['values']=[...setup.values];
    if(setup.mode!=='spring')values[2]=planets[planet].g;
    setSetup({...setup,planet,values});close();
  }
  function save(){
    if(name.trim()&&notebook.save(name,setup)){
      close();inform('Saved to notebook');
    }
  }
  const stageHeight=expanded?Math.max(190,Math.min(height-(small?145:130),width*.82)):
    stacked?Math.max(216,Math.min(405,sceneWidth*.60)):Math.max(350,Math.min(sceneWidth*.54,height-(short?398:434)));
  const label=sheet==='theory'?current.title:sheet==='labs'?'Simulations':
    sheet==='planet'?'Environment':sheet==='notebook'?'Notebook':
    sheet==='sync'?'Notebook sync':sheet==='help'?'Using Concept Lab':
    sheet==='save'?'Save experiment':'Delete experiment?';
  const tabs = ([
    ['labs','Simulations',FlaskConical],['notebook','Notebook',NotebookText],
  ] as const).map(([target,title,Icon])=>{
    const chosen=target==='notebook'?sheet==='notebook':sheet!=='notebook';
    return <Tap key={title} label={title} onPress={()=>open(target)}
      hover={chosen?C.soft:C.bg} style={{gap:8,height:40,backgroundColor:chosen?C.soft:'transparent',paddingHorizontal:small?9:15}}>
      <Icon size={18} color={chosen?C.blue:C.muted} strokeWidth={2.2}/>
      {!small&&<T size={14} color={chosen?C.blue:C.muted} weight="bold">{title}</T>}
    </Tap>;
  });
  const canSave=!!store&&status!=='Storage error'&&store.entries.length<200;
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    <StatusBar style="dark"/>
    {!expanded&&<View style={{backgroundColor:'white',paddingHorizontal:pad,borderBottomWidth:1,borderBottomColor:C.line}}>
      <View style={{...between,height:small?66:short?68:76,width:'100%',alignSelf:'center',maxWidth:mainWidth}}>
        <View style={{flex:1}}><Logo/></View>
        <View style={{...row,gap:small?1:8}}>{small?tabs[1]:tabs}</View>
        <View style={{...row,flex:small?undefined:1,gap:small?1:15,justifyContent:'flex-end'}}>
          <Tap label="Notebook sync" onPress={()=>open('sync')} hover={C.bg} style={{paddingHorizontal:small?7:9,height:38,gap:7}}>
            <SyncIcon size={19} color={problem?C.red:local?C.muted:status==='Synced'?C.green:C.blue}/>
            {!small&&<T size={13} color={problem?C.red:C.muted}>{status}</T>}
          </Tap>
          {!small&&<View style={{width:1,height:23,backgroundColor:C.line}}/>}
          <Tap label="Help" onPress={()=>open('help')} hover={C.bg} style={{width:small?30:36,height:38}}>
            <CircleHelp size={20} color={C.muted}/>
          </Tap>
        </View>
      </View>
    </View>}
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{flexGrow:1,paddingHorizontal:expanded?10:pad,paddingBottom:expanded?10:30,justifyContent:expanded?'center':'flex-start'}}>
      <Enter style={{width:'100%',alignSelf:'center',maxWidth:expanded?undefined:mainWidth}}>
        {!expanded&&<View style={{...between,paddingTop:small?20:short?22:33,paddingBottom:small?17:short?21:28,gap:6}}>
          <Tap label="Choose simulation" onPress={()=>open('labs')} style={{gap:phone?5:12,flexShrink:1,justifyContent:'flex-start'}}>
            <T size={width<380?20:phone?22:small?25:width<960?29:34} numberOfLines={1} adjustsFontSizeToFit weight="heavy" style={{flexShrink:1}}>
              {current.title}
            </T>
            <ChevronDown color={C.muted} size={phone?17:23} strokeWidth={2.5}/>
          </Tap>
          <View style={{...row,gap:small?7:12}}>
            <Button label="Theory" small={small} icon={<BookOpen size={18} color={C.ink}/>} onPress={()=>open('theory')}/>
            <Button label="Save experiment" primary small={small} icon={<Bookmark size={18} color="white" strokeWidth={2.25}/>} onPress={()=>{
              setName(current.title+' · '+planets[setup.planet].title);open('save');
            }}/>
          </View>
        </View>}
        <View style={{flexDirection:stacked?'column':'row',gap:small?14:22,alignItems:'stretch'}}>
          <View style={{flex:stacked?undefined:1,gap:small?12:18}}>
            <Stage setup={setup} compact={small} expanded={expanded} height={stageHeight}
              expand={()=>{setExpanded(v=>!v);scroll.current?.scrollTo({y:0,animated:false});}}
              planet={()=>open('planet')} visible={!sheet} version={version} playing={playing} play={setPlaying}/>
            {!expanded&&<Results setup={setup} compact={small||sceneWidth<590}/>}
          </View>
          {!expanded&&<View style={{width:stacked?'100%':rightWidth}}>
            <View style={{flexGrow:1}}>
              <Parameters setup={setup} onChange={setSetup} compact={small||short} reset={()=>load(initial(setup.mode))}/>
            </View>
          </View>}
        </View>
      </Enter>
    </ScrollView>
    {!!toast&&<Enter style={{position:'absolute',bottom:30,alignSelf:'center'}}>
      <Tap label="Open saved experiments" onPress={()=>{setToast('');open('notebook');}} style={{backgroundColor:C.ink,paddingVertical:13,paddingHorizontal:19}}>
        <CircleCheck color="#96f0d6" size={18}/><T weight="bold" color="white">{status==='Storage error'?'Could not save locally':toast}</T>
      </Tap>
    </Enter>}
    {!!sheet&&<Sheet key={sheet} title={label} close={close}>
      {sheet==='labs'&&modes.map(mode=>{
        const Icon=icons[mode];
        const selected=mode===setup.mode;
        return <Tap key={mode} label={labs[mode].title} onPress={()=>selected?close():load(initial(mode))} hover={C.bg}
          style={{...itemStyle,backgroundColor:selected?C.soft:C.white,borderColor:selected?'#ccceff':C.line}}>
          <Icon color={C.blue} size={23}/>
          <View style={{flex:1,gap:3}}><T size={15} weight="heavy">{labs[mode].title}</T>
            <T color={C.muted} size={13}>{labs[mode].detail}</T></View>
          {selected?<Check color={C.blue} size={18}/>:<ArrowRight size={16} color={C.muted}/>}
        </Tap>;
      })}
      {sheet==='planet'&&<>
        <T color={C.muted}>{setup.mode==='spring'?'Change the landscape. Horizontal spring motion is independent of gravity.':'Choose a landscape and apply its surface gravity. You can fine-tune gravity under Parameters.'}</T>
        {(Object.keys(planets) as Planet[]).map(p=><Tap key={p} label={planets[p].title} onPress={()=>changeWorld(p)}
          hover={C.bg} style={{...itemStyle,backgroundColor:p===setup.planet?C.soft:C.white}}>
          <World planet={p}/><T weight="bold" style={{flex:1}}>{planets[p].title}</T>
          {setup.mode!=='spring'&&<T color={C.muted}>{planets[p].g.toFixed(2)} m/s²</T>}
          {p===setup.planet&&<Check size={17} color={C.blue}/>}
        </Tap>)}
      </>}
      {sheet==='theory'&&<>
        <T size={24} weight="heavy" color={C.blue} style={{textAlign:'center',padding:20,backgroundColor:C.soft,borderRadius:14}}>{current.formula}</T>
        <T color={C.muted} style={{lineHeight:23}}>{current.explanation}</T>
        <View style={{...row,gap:8,marginTop:6}}><Lightbulb size={19} color="#e58928"/><T size={16} weight="bold">Try it yourself</T></View>
        <T color={C.muted} style={{lineHeight:22}}>{current.challenge}</T>
        <Button label="Load example" primary onPress={()=>load({...initial(setup.mode),values:[...current.example]})}/>
      </>}
      {sheet==='save'&&<>
        <T color={C.muted}>Experiment name</T>
        <TextInput value={name} onChangeText={setName} onSubmitEditing={save} returnKeyType="done" selectTextOnFocus
          accessibilityLabel="Experiment name" maxLength={64}
          style={{fontFamily:'semi',fontSize:15,color:C.ink,borderWidth:1,borderColor:'#b4bbce',borderRadius:12,padding:14}}/>
        <T size={13} color={C.muted}>{current.fields.map((f,i)=>setup.values[i]+' '+f.unit).join('    ·    ')}</T>
        {!canSave&&<T color={C.red}>{store&&store.entries.length>=200?'Notebook full. Delete an experiment first.':'Local storage is unavailable.'}</T>}
        <Button label="Save to notebook" primary onPress={save} disabled={!canSave||!name.trim()}/>
      </>}
      {sheet==='notebook'&&<>
        {!store?.entries.length?<View style={{alignItems:'center',gap:10,paddingVertical:14}}>
          <NotebookText size={44} color={C.blue}/><T size={18} weight="heavy">No saved experiments yet</T>
          <T color={C.muted} style={{textAlign:'center',marginBottom:8}}>Use the bookmark button to save a setup and replay it later.</T>
          <Button primary label="Back to simulation" onPress={close}/>
        </View>:store.entries.map(entry=><View key={entry.id} style={itemStyle}>
          <Tap label={'Open '+entry.name} onPress={()=>load(entry.setup)} style={{flex:1,alignItems:'flex-start',flexDirection:'column',gap:6}}>
            <T size={15} weight="heavy" numberOfLines={2}>{entry.name}</T>
            <T size={12} color={C.blue}>{labs[entry.setup.mode].title} · {planets[entry.setup.planet].title}</T>
            <T size={12} color={C.muted}>{labs[entry.setup.mode].fields.map((f,i)=>entry.setup.values[i]+' '+f.unit).join('  ·  ')}</T>
          </Tap>
          <Tap label={'Delete '+entry.name} onPress={()=>{setDeletion(entry);open('delete');}} hover="#fff4f2" style={{width:34,height:38}}>
            <Trash2 color={C.muted} size={17}/>
          </Tap>
        </View>)}
        <Tap label="View sync details" onPress={()=>open('sync')} style={{padding:8}}><SyncIcon color={problem?C.red:C.muted} size={16}/><T size={13} color={problem?C.red:C.muted}>{status}</T></Tap>
      </>}
      {sheet==='delete'&&deletion&&<>
        <T color={C.muted}>“{deletion.name}” will be removed from this notebook.</T>
        <View style={{...row,gap:12}}>
          <Button label="Cancel" onPress={()=>open('notebook')} style={{flex:1}}/>
          <Button label="Delete" primary onPress={()=>{notebook.remove(deletion.id);setDeletion(null);open('notebook');}} style={{backgroundColor:C.red,borderColor:C.red,flex:1}}/>
        </View>
      </>}
      {sheet==='sync'&&<>
        <View style={itemStyle}><SyncIcon size={26} color={problem?C.red:C.blue}/>
          <View style={{flex:1,gap:4}}>
            <T weight="heavy" size={16}>{status}</T><T color={C.muted} size={13}>{store?.entries.length??0} saved  ·  {notebook.dirty} pending</T>
          </View>
        </View>
        <T color={C.muted} style={{lineHeight:22}}>{status==='Storage error'?'Local storage could not be accessed. Check available space and reopen the app.':
          !notebook.available?'This build saves on this device. Connect the notebook API to enable sync.':
          'Your notebook belongs to this device. Changes are saved here first and synced to the server when connected.'}</T>
        {notebook.available&&!!store&&<>
          <Tap label="Work offline" checked={store.local} onPress={notebook.toggleLocal} style={{...between,paddingVertical:8}}>
            <T weight="bold">Work offline</T><Toggle value={store.local}/>
          </Tap>
          <Button primary icon={<RefreshCw size={16} color="white"/>} label="Sync now" onPress={notebook.sync} disabled={store.local||status==='Syncing'}/>
        </>}
      </>}
      {sheet==='help'&&<>
        <T weight="heavy" size={16}>Explore a simulation</T>
        <T color={C.muted}>Tap the title to switch experiments. Drag a slider to change the motion or choose a planet to change the environment.</T>
        <T weight="heavy" size={16}>Inspect a moment</T>
        <T color={C.muted}>Move the playback slider to pause at any point. The scene automatically fits large trajectories. Use the measurements to compare runs.</T>
        <T weight="heavy" size={16}>Keep a result</T>
        <T color={C.muted}>Save with the bookmark, then open Notebook to replay the settings. The cloud icon shows sync details.</T>
        <Button label="Got it" primary onPress={close}/>
      </>}
    </Sheet>}
  </SafeAreaView>;
}

export default function App(){
  const [ready,error]=useFonts({medium:PlusJakartaSans_500Medium,semi:PlusJakartaSans_600SemiBold,bold:PlusJakartaSans_700Bold,heavy:PlusJakartaSans_800ExtraBold});
  return <SafeAreaProvider>{ready||error?<Lab/>:<ActivityIndicator style={{flex:1}} color={C.blue}/>}</SafeAreaProvider>;
}
