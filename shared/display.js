import { duration } from './state.js';
export const APP = 'bambu_status';
export function printerBitmap(kind, frame = 0) {
  const pixels = Array.from({ length: 16 }, () => Array(16).fill('.'));
  const line = (x, y, w, h, char) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) pixels[j][i] = char; };
  line(1, 1, 14, 1, 'g'); line(1, 2, 1, 12, 'g'); line(14, 2, 1, 12, 'g');
  line(1, 14, 14, 1, 'g'); line(3, 12, 10, 1, 'w'); line(3, 3, 10, 1, 'g');
  if (['printing', 'preparing'].includes(kind)) {
    const x = [4, 6, 8, 10, 8, 6][frame % 6];
    line(x, 4, 3, 2, 'w'); line(x + 1, 6, 1, 2, 'c');
    if (kind === 'printing') { line(5, 10, 6, 2, 'c'); line(6, 9, 4, 1, 'c'); }
  } else if (kind === 'done') {
    for (const [x, y] of [[4,8],[5,9],[6,10],[7,9],[8,8],[9,7],[10,6],[11,5]]) line(x,y,1,1,'c');
  } else if (kind === 'paused') {
    line(5,5,2,6,'c'); line(9,5,2,6,'c');
  } else if (['error','failed'].includes(kind)) {
    line(7,4,2,5,'c'); line(7,10,2,1,'c');
  } else if (['offline','stale','cancelled'].includes(kind)) {
    for(let i=0;i<6;i++) { line(5+i,5+i,1,1,'c'); line(10-i,5+i,1,1,'c'); }
  } else { line(6,4,4,2,'w'); line(7,6,2,2,'c'); }
  return ['! XPM2', '16 16 4 1', '. c #000000', 'g c #526075', 'w c #D5E4F0', 'c c ' + (kind === 'done' ? '#43DF8C' : ['error','failed'].includes(kind) ? '#FF5268' : ['paused','preparing','stale','cancelled'].includes(kind) ? '#FFB547' : '#43BEFF'), ...pixels.map(row => row.join(''))].join('\n');
}
export function render(view, frame, config) {
  const text = (id, value, x, y, display = 'front', font = 'small', color = view.color) => ({
    id, type: 'text', display, x, y, align: 'top_left', text: value, font, color, timeout: 12, z_index: 3
  });
  const rect = (id, x, y, width, height, color, display = 'front', z = 0) => ({
    id, type: 'rectangle', display, x, y, align: 'top_left', width, height,
    fill: 'solid', fill_colors: [color], border_width: 0, timeout: 12, z_index: z
  });
  const moving = ['printing','preparing'].includes(view.kind);
  const showPercent = ['printing','done','paused'].includes(view.kind) && view.percent !== null;
  const title = view.label + (showPercent ? ' ' + view.percent + '%' : '');
  const detail = view.kind === 'printing' ? duration(view.remaining) : view.kind === 'preparing' ? 'PREPARE' : view.kind === 'done' ? 'FINISHED' : view.kind === 'paused' ? 'CHECK' : view.kind === 'offline' ? 'NO LINK' : view.kind === 'stale' ? 'STALE' : ['failed','error'].includes(view.kind) ? 'CHECK' : config.printerName;
  const progress = showPercent ? Math.max(1, Math.round(52 * view.percent / 100)) : moving ? 8 : 1;
  const progressX = showPercent || !moving ? 20 : 20 + frame % 12 * 4;
  const elements = [
    rect('front_bg',0,0,72,16,'#000000FF'), rect('back_bg',0,0,160,80,'#000000FF','back'),
    { id:'printer',type:'xpmbitmap',data:printerBitmap(view.kind,frame),display:'front',x:0,y:0,align:'top_left',timeout:12,z_index:2 },
    text('title',title,20,0), text('detail',detail,20,7,'front','small','#D5E4F0FF'),
    rect('track',20,15,52,1,'#243043FF','front',1), rect('progress',progressX,15,progress,1,view.color,'front',2),
    text('back_title','BAMBU STATUS / '+config.printerName,4,3,'back'),
    text('back_state',view.label,4,17,'back','normal'),
    text('back_progress',showPercent?'Progress: '+view.percent+'%':'Progress: --',4,35,'back'),
    text('back_time','Remaining: '+(view.kind==='printing'?duration(view.remaining):'--'),4,46,'back'),
    text('back_layer',view.layer!==null && view.layer!==undefined ? `Layer: ${view.layer}/${view.totalLayers ?? '--'}`:'Layer: --',4,57,'back'),
    text('back_note',view.error?'Error: '+view.error:'LOCAL / READ ONLY',4,68,'back')
  ];
  return { application_name: APP, priority: config.priority, elements };
}
