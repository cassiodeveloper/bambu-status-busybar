import fs from 'node:fs';
import tls from 'node:tls';
import crypto from 'node:crypto';
import http from 'node:http';
import mqtt from 'mqtt';
import { classify, mergeReport } from './state.js';


const config = JSON.parse(process.env.BAMBU_STATUS_CONFIG_JSON || fs.readFileSync(process.argv[2] || 'config.local.json','utf8'));
delete process.env.BAMBU_STATUS_CONFIG_JSON;
for (const key of ['printerHost','printerSerial','printerAccessCode','printerFingerprint','bridgeToken']) {
  if (typeof config[key] !== 'string' || !config[key]) throw new Error('Missing configuration: '+key);
}
config.printerName ||= 'P2S';
if (!/^[A-Za-z0-9 _.-]{1,12}$/.test(config.printerName)) throw new Error('printerName must be 1-12 ASCII letters/digits/spaces');
config.healthPort ??= 17843; config.staleSeconds ??= 30;
if (!Number.isInteger(config.healthPort) || config.healthPort<1024 || config.healthPort>65535) throw new Error('Invalid healthPort');
if (!Number.isFinite(config.staleSeconds) || config.staleSeconds<10) throw new Error('staleSeconds must be at least 10');

const pin=config.printerFingerprint.replaceAll(':','').toUpperCase();
if (!/^[A-F0-9]{64}$/.test(pin)) throw new Error('Invalid SHA-256 fingerprint');
const log = message => console.log(new Date().toISOString()+' '+message);
let report={}, seenAt=0, connected=false, stopping=false, client, appRequests=0;
const view = () => classify(report,{connected,seenAt,staleMs:config.staleSeconds*1000});
const snapshot = () => ({ service:'bambu-status-bridge', pid:process.pid, version:'0.2.0', printer:config.printerName, ...view(), connected,
  reportAgeSeconds:seenAt?Math.floor((Date.now()-seenAt)/1000):null, appRequests,
  architecture:'data-only companion; on-device app owns display' });
function respond(res,code,value){
  const body=JSON.stringify(value);
  res.writeHead(code,{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store','Connection':'close'});res.end(body);
}
const health=http.createServer((req,res)=>{
  if(!['/status','/health'].includes(req.url))return respond(res,404,{error:'not_found'});
  const fresh=connected&&seenAt&&Date.now()-seenAt<=config.staleSeconds*1000;
  respond(res,req.url==='/health'&&!fresh?503:200,snapshot());
});
config.bridgeHost ||= '127.0.0.1'; config.bridgePort ??= 17844;
if(!Number.isInteger(config.bridgePort)||config.bridgePort<1024||config.bridgePort>65535)throw new Error('Invalid bridgePort');
if(config.bridgeToken.length<32)throw new Error('bridgeToken must be at least 32 characters');
const api=http.createServer((req,res)=>{
  if(req.method!=='GET'||req.url!=='/v1/status')return respond(res,404,{error:'not_found'});
  const received=Buffer.from(String(req.headers['x-bambu-token']||''));
  const expected=Buffer.from(config.bridgeToken);
  if(received.length!==expected.length||!crypto.timingSafeEqual(received,expected))return respond(res,401,{error:'unauthorized'});
  appRequests++;
  respond(res,200,{schema:1,printer:config.printerName,view:view()});
});
await new Promise((resolve,reject)=>{health.once('error',reject);health.listen(config.healthPort,'127.0.0.1',resolve);});
try {
  await new Promise((resolve,reject)=>{api.once('error',reject);api.listen(config.bridgePort,config.bridgeHost,resolve);});
}catch(error){health.close();throw error;}
log('Data-only bridge started; the bridge never draws or launches an app');
function pinnedCertificate() {
  return new Promise((resolve,reject)=>{
    // Discovery handshake carries no credentials. Trust only the fingerprint
    // the owner configured, then give MQTT the exact pinned leaf as its CA.
    const socket=tls.connect({host:config.printerHost,port:8883,rejectUnauthorized:false},()=>{
      try {
        const raw=socket.getPeerCertificate().raw;
        const actual=crypto.createHash('sha256').update(raw).digest('hex').toUpperCase();
        if(actual!==pin) throw new Error('Printer certificate fingerprint mismatch');
        const pem='-----BEGIN CERTIFICATE-----\n'+raw.toString('base64').match(/.{1,64}/g).join('\n')+'\n-----END CERTIFICATE-----\n';
        resolve(pem); socket.end();
      } catch(e) { reject(e); socket.destroy(); }
    });
    socket.setTimeout(8000,()=>socket.destroy(new Error('Printer TLS timeout')));
    socket.once('error',reject);
  });
}
let bootstrapTimer;
async function connectPrinter() {
  if(stopping) return;
  try {
    const ca=await pinnedCertificate();
    if(stopping)return;
    client=mqtt.connect({protocol:'mqtts',host:config.printerHost,port:8883,
      username:'bblp',password:config.printerAccessCode,
      clientId:'bambustatus_'+crypto.randomBytes(6).toString('hex'),
      ca,allowPartialTrustChain:true,rejectUnauthorized:true,
      checkServerIdentity:(_host,cert)=>crypto.createHash('sha256').update(cert.raw).digest('hex').toUpperCase()===pin?undefined:new Error('Printer certificate mismatch'),
      clean:true,keepalive:20,reconnectPeriod:5000,connectTimeout:8000,resubscribe:true});
    client.on('connect',()=>{
      connected=true; seenAt=0; report={}; log('MQTT authenticated');
      client.subscribe('device/'+config.printerSerial+'/report',{qos:0},(error,granted)=>{
        if(error || !granted?.length || granted.some(g=>g.qos===128)) {
          log('MQTT status subscription rejected'); connected=false; client.end(true);
          bootstrapTimer=setTimeout(connectPrinter,10000);
        } else log('Read-only status subscription active');
      });
    });
    client.on('message',(topic,payload)=>{
      if(topic!=='device/'+config.printerSerial+'/report' || payload.length>1024*1024)return;
      try {
        const data=JSON.parse(payload.toString());
        if(data.print && typeof data.print==='object' && !Array.isArray(data.print)) {
          report=mergeReport(report,data.print);seenAt=Date.now();
        }
      } catch { log('Ignored malformed printer report'); }
    });
    client.on('offline',()=>{connected=false;});
    client.on('close',()=>{connected=false;});
    client.on('error',error=>log('MQTT error: '+(error.code || 'connection/authentication failed')));
  } catch(error) {
    log(error.message==='Printer certificate fingerprint mismatch'?error.message:'Printer unavailable; retry in 10 seconds');
    bootstrapTimer=setTimeout(connectPrinter,10000);
  }
}
void connectPrinter();
function shutdown(){
  if(stopping)return;stopping=true;clearTimeout(bootstrapTimer);
  if(client)client.end(true);
  api.close();health.close();log('Bridge stopped');process.exit(0);
}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
