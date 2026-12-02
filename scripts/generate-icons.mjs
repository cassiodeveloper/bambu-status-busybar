import fs from 'node:fs';
import { png } from './png.mjs';
const front=['.bbbhh..','bDWWWh..','sDWWWbh.','sDcwDbh.','sDDDDbh.','sDccDbh.','sbbbbbh.','.sssss..'];
const palette={'.':[0,0,0,0],b:[153,174,197,255],h:[228,240,250,255],s:[75,96,123,255],D:[31,43,59,255],W:[68,84,108,255],c:[60,179,226,255],w:[167,231,255,255]};
const back=['..#######..','.#########.','###########','##.......##','##..###..##','##...#...##','##.......##','##.#####.##','###########','.#########.','..#######..'];
function make(rows,colors,file){const size=rows.length;if(!rows.every(row=>row.length===size))throw new Error('Bad icon grid');fs.writeFileSync(file,png(size,size,rows.flatMap(row=>[...row].flatMap(c=>colors[c]))));}
make(front,palette,'src/appmeta/icon_front_8x8.png');
make(back,{'.':[0,0,0,0],'#':[136,136,136,255]},'src/appmeta/icon_back_11x11.png');
