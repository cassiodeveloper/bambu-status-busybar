import {test} from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {spawn} from 'node:child_process';
const freePort=()=>new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
test('LAN API requires token and exposes only status; companion never calls BUSY Bar',{timeout:8000},async()=>{
  const healthPort=await freePort(),bridgePort=await freePort();
  const config={printerHost:'127.0.0.1',printerSerial:'test',printerAccessCode:'test',printerFingerprint:'0'.repeat(64),bridgeToken:'x'.repeat(64),bridgeHost:'127.0.0.1',bridgePort,healthPort};
  const child=spawn(process.execPath,['src/main.js'],{cwd:new URL('..',import.meta.url),env:{...process.env,BAMBU_STATUS_CONFIG_JSON:JSON.stringify(config)},stdio:'ignore'});
  try{
    let response;
    for(let i=0;i<60;i++){
      try{response=await fetch('http://127.0.0.1:'+healthPort+'/status');break;}catch{await new Promise(r=>setTimeout(r,50));}
    }
    assert.ok(response?.ok,'Companion started');
    const url='http://127.0.0.1:'+bridgePort+'/v1/status';
    assert.equal((await fetch(url)).status,401);
    assert.equal((await fetch(url,{headers:{'X-Bambu-Token':'wrong'}})).status,401);
    const valid=await fetch(url,{headers:{'X-Bambu-Token':config.bridgeToken}});
    assert.equal(valid.status,200);const payload=await valid.json();
    assert.equal(payload.schema,1);assert.equal(payload.view.kind,'offline');
    assert.equal(payload.printerSerial,undefined);assert.equal(payload.printerAccessCode,undefined);
    assert.equal((await fetch(url,{method:'POST',headers:{'X-Bambu-Token':config.bridgeToken}})).status,404);
    assert.equal((await fetch('http://127.0.0.1:'+bridgePort+'/status')).status,404);
  }finally{child.kill();}
});
