import fs from 'node:fs';
import assert from 'node:assert/strict';
const manifest=JSON.parse(fs.readFileSync('src/appmeta/manifest.json'));
assert.match(manifest.id,/^[a-z0-9_-]+(?:\.[a-z0-9_-]+){2,}$/);assert.ok(manifest.id.length<=32);
assert.ok(!manifest.id.startsWith('app.busy.'));assert.match(manifest.version,/^\d+\.\d+\.\d+$/);
assert.ok(manifest.name.length>=1&&manifest.name.length<=32);
for(const[file,w,h]of[['screenshots/front-1.png',72,16],['screenshots/back-1.png',160,80],['src/appmeta/icon_front_8x8.png',8,8],['src/appmeta/icon_back_11x11.png',11,11]]){
  const image=fs.readFileSync(file);assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16),w);assert.equal(image.readUInt32BE(20),h);assert.equal(image[24],8);assert.ok(image.length<2*1024*1024);
}
const listing=fs.readFileSync('catalog/manifest.yml.template','utf8');
const short=listing.match(/^short_description: (.+)$/m)[1];assert.ok(short.length>=10&&short.length<=120);
assert.ok(fs.existsSync('LICENSE')&&fs.existsSync('package-lock.json')&&fs.existsSync('companion/package-lock.json'));
const description=fs.readFileSync('docs/CATALOG.md','utf8');assert.ok(description.length>=50&&description.length<=4000,'Catalog description must be 50-4000 characters');
const app=fs.readFileSync('dist/'+manifest.id+'/scripts/main.js','utf8');
assert.ok(app.includes('localhost'));assert.ok(!app.includes('192.168.18.'));
console.log('Local metadata, native images, lock files and default build address: passed.');
console.log('Official remote catalog validation has not been run.');
