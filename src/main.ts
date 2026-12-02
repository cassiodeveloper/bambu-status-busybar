import { device } from '@shared/device';
import { render as renderStatus } from '@shared/display.js';
import manifest from './appmeta/manifest.json';

const APP = manifest.id;
type View = { kind:string;label:string;color:string;percent:number|null;remaining:number|null;layer:number|null;totalLayers:number|null;error:string|null };
const blank = (label:string,kind='offline'):View => ({kind,label,color:'#788699FF',percent:null,remaining:null,layer:null,totalLayers:null,error:null});
let state:View=blank('SETUP','waiting');
let printerName='P2S', endpoint='', token='', refreshMs=2000;
let stopped=false, drawing=false, dirty=false, polling=false, frame=0, failures=0;
let pollTimer:ReturnType<typeof setTimeout>|undefined;
let animationTimer:ReturnType<typeof setInterval>|undefined;
let unbind:()=>void=()=>{};
let settingsReady=false;
let drawPromise:Promise<unknown>=Promise.resolve();
let lastElements:Record<string,string>={};
const report=()=>console.error(APP+': request failed');

function draw():void {
  if(stopped)return;
  if(drawing){dirty=true;return;}
  dirty=false;
  const payload=renderStatus(state,frame++,{printerName,priority:50});
  payload.application_name=APP;
  const hints:Record<string,[string,string]>={SETUP:['WEB UI','OPEN WEB APP SETTINGS'],'NO BRIDGE':['START PC','START COMPANION ON PC'],'BAD KEY':['SETTINGS','CHECK COMPANION TOKEN']};
  const hint=hints[state.label];
  if(hint)payload.elements.forEach(element=>{if(element.type==='text'&&element.id==='detail')element.text=hint[0];if(element.type==='text'&&element.id==='back_note')element.text=hint[1];});
  const next:Record<string,string>={};
  payload.elements.forEach(element=>{ element.timeout=0; next[element.id]=JSON.stringify(element); });
  payload.elements=payload.elements.filter(element=>next[element.id]!==lastElements[element.id]);
  if(!payload.elements.length)return;
  drawing=true;
  drawPromise=device.DisplayDraw(payload).then(()=>{lastElements=next;},report).then(()=>{drawing=false;if(dirty&&!stopped)draw();});
}
function update(next:View):void {
  if(stopped)return;
  state=next;
  const animated=state.kind==='printing'||state.kind==='preparing';
  if(animated&&animationTimer===undefined)animationTimer=setInterval(draw,1000);
  if(!animated&&animationTimer!==undefined){clearInterval(animationTimer);animationTimer=undefined;}
  draw();
}
async function poll():Promise<void>{
  if(stopped||polling||!endpoint)return;
  if(pollTimer!==undefined){clearTimeout(pollTimer);pollTimer=undefined;}
  polling=true;
  try{
    const response=await fetch(endpoint+'/v1/status',{headers:{'X-Bambu-Token':token}});
    if(stopped)return;
    if(response.status===401){update(blank('BAD KEY'));failures++;}
    else {
      if(!response.ok)throw new Error('Bridge response');
      const body=await response.json() as {schema:number;printer:string;view:View};
      if(stopped)return;
      const value=body.view;
      if(body.schema!==1||!value||!['printing','preparing','paused','done','failed','idle','cancelled','error','offline','stale','waiting','unknown'].includes(value.kind)||!/^[A-Z %0-9-]{1,12}$/.test(value.label)||!/^#[0-9a-fA-F]{8}$/.test(value.color))throw new Error('Invalid bridge data');
      if(typeof body.printer==='string'&&/^[A-Za-z0-9 _.-]{1,12}$/.test(body.printer))printerName=body.printer;
      const numeric=(n:unknown):number|null=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
      update({...value,percent:numeric(value.percent)===null?null:Math.min(100,Math.round(value.percent as number)),remaining:numeric(value.remaining),layer:numeric(value.layer),totalLayers:numeric(value.totalLayers),error:value.error&&/^[0-9]{1,16}$/.test(value.error)?value.error:null});
      failures=0;
    }
  }catch{if(!stopped){update(blank('NO BRIDGE'));failures++;}}
  finally{
    polling=false;
    if(!stopped)pollTimer=setTimeout(()=>{void poll();},failures?Math.min(30000,5000*failures):refreshMs);
  }
}
function stop():void{
  if(stopped)return;
  // Guard every asynchronous completion before releasing the runtime handles.
  stopped=true;
  if(pollTimer!==undefined)clearTimeout(pollTimer);
  if(animationTimer!==undefined)clearInterval(animationTimer);
  setTimeout(unbind,0);
  // Clear after an already-sent draw settles, so it cannot resurrect the screen.
  void drawPromise.then(()=>device.DisplayClear({application_name:APP})).catch(report);
}
async function initialize():Promise<void>{
  try{
    const settings=await device.AppsSettingsGet({app_id:APP});
    if(stopped)return;
    const values=settings.values;
    const url=typeof values.bridge_url==='string'?values.bridge_url.trim().replace(/\/+$/,''):'';
    const key=typeof values.bridge_token==='string'?values.bridge_token:'';
    if(!/^http:\/\/[a-zA-Z0-9.-]+:[0-9]{2,5}$/.test(url)||key.length<32){update(blank('SETUP','waiting'));return;}
    endpoint=url;token=key;
    refreshMs=typeof values.refresh_seconds==='number'?Math.max(2,Math.min(30,values.refresh_seconds))*1000:2000;
    settingsReady=true;
    update(blank('CONNECT','waiting'));
    void poll();
  }catch{if(!stopped)update(blank('SETUP','waiting'));}
}
function main():void{
  unbind=listen('input',event=>{
    if(stopped)return;
    if(event.key==='back'&&event.action==='short'){stop();return;}
    if((event.key==='ok'||event.key==='start')&&event.action==='short'){
      if(settingsReady){update(blank('REFRESH','waiting'));void poll();}
      else void initialize();
    }
  });
  draw();void initialize();
}
main();
