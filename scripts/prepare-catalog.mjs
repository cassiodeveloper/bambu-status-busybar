import fs from 'node:fs';
const [origin,sha]=process.argv.slice(2);
if(!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\.git$/.test(origin||'')||!/^[a-f0-9]{40}$/.test(sha||''))throw new Error('Usage: node scripts/prepare-catalog.mjs https://github.com/OWNER/REPO.git FULL_40_CHAR_PUBLIC_COMMIT_SHA');
const draft=fs.readFileSync('catalog/manifest.yml.template','utf8').replace('https://github.com/cassiodeveloper/bambu-status-busybar.git',origin).replace('REPLACE_WITH_PUBLIC_SOURCE_COMMIT_SHA',sha);
fs.writeFileSync('catalog/manifest.yml',draft);
console.log('Prepared catalog/manifest.yml. Submit only this file under applications/io.github.cassiodeveloper.bambu/manifest.yml in busy-app/busy-apps-catalog.');
