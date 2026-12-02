import type { DisplayDrawParams } from '@busy-app/busy-lib';
export function render(view:{kind:string;label:string;color:string;percent:number|null;remaining:number|null;layer:number|null;totalLayers:number|null;error:string|null},frame:number,config:{printerName:string;priority:number}):DisplayDrawParams;
export function printerBitmap(kind:string,frame?:number):string;
