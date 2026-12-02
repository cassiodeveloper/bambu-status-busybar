import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, mergeReport, duration } from '../src/state.js';

const fresh = { connected:true,seenAt:1000,now:2000 };
test('delta-only progress updates preserve the printer state and remaining time',()=>{
  const first={gcode_state:'RUNNING',mc_percent:15,mc_remaining_time:80};
  const merged=mergeReport(first,{mc_percent:16});
  assert.equal(classify(merged,fresh).kind,'printing');
  assert.equal(merged.mc_remaining_time,80);
  assert.equal(merged.mc_percent,16);
  assert.equal(first.mc_percent,15);
});
test('new print does not inherit last job completion or failure',()=>{
  const next=mergeReport({gcode_state:'FAILED',mc_percent:100,print_error:123},{gcode_state:'PREPARE'});
  const view=classify(next,fresh);
  assert.equal(view.kind,'preparing');assert.equal(view.percent,null);assert.equal(view.error,null);
});
test('loss of connection and stale reports override a previous green completion',()=>{
  const done={gcode_state:'FINISH',mc_percent:100};
  assert.equal(classify(done,{...fresh,connected:false}).kind,'offline');
  assert.equal(classify(done,{...fresh,now:40000}).kind,'stale');
  assert.equal(classify(done,{...fresh,seenAt:0}).kind,'waiting');
});
test('paused with a print error is an error; zero string is not an error',()=>{
  assert.equal(classify({gcode_state:'PAUSE',print_error:123},fresh).kind,'error');
  assert.equal(classify({gcode_state:'PAUSE',print_error:'0'},fresh).kind,'paused');
});
test('failed or unknown is never displayed as a successful completion',()=>{
  assert.equal(classify({gcode_state:'FAILED',mc_percent:100,print_error:0},fresh).kind,'failed');
  assert.equal(classify({gcode_state:'FUTURE_STATE'},fresh).kind,'unknown');
  assert.equal(classify({gcode_state:'CANCELED'},fresh).kind,'cancelled');
});
test('invalid progress and time are handled without fabricating a time',()=>{
  const view=classify({gcode_state:'RUNNING',mc_percent:Infinity,mc_remaining_time:-1},fresh);
  assert.equal(view.percent,null);assert.equal(duration(view.remaining),'--');
  assert.equal(duration(83),'1h 23m');
});

