const active = new Set(['PREPARE', 'RUNNING']);
const terminal = new Set(['FINISH', 'FAILED', 'CANCELED', 'CANCELLED', 'IDLE']);
export function mergeReport(previous, report) {
  // MQTT reports are patches, not complete snapshots. Do not retain the last
  // job's 100%/error when a new job starts before its first progress packet.
  const reset = active.has(report.gcode_state) && terminal.has(previous.gcode_state);
  const next = reset ? {} : { ...previous };
  for (const key of ['gcode_state', 'mc_percent', 'mc_remaining_time', 'layer_num', 'total_layer_num', 'print_error']) {
    if (Object.hasOwn(report, key)) next[key] = report[key];
  }
  return next;
}
const finite = value => typeof value === 'number' && Number.isFinite(value);
export function classify(report, { connected, seenAt, now = Date.now(), staleMs = 30000 }) {
  if (!connected) return { kind: 'offline', label: 'OFFLINE', color: '#788699FF' };
  if (!seenAt) return { kind: 'waiting', label: 'WAIT', color: '#788699FF' };
  if (now - seenAt > staleMs) return { kind: 'stale', label: 'NO DATA', color: '#FFB547FF' };
  const raw = typeof report.gcode_state === 'string' ? report.gcode_state.toUpperCase() : '';
  const error = Number(report.print_error);
  const hasError = Number.isFinite(error) && error !== 0;
  const map = {
    RUNNING: ['printing', 'PRINT', '#43BEFFFF'],
    PREPARE: ['preparing', 'PREP', '#43BEFFFF'],
    PAUSE: ['paused', 'PAUSED', '#FFB547FF'],
    FINISH: ['done', 'DONE', '#43DF8CFF'],
    FAILED: ['failed', 'FAILED', '#FF5268FF'],
    IDLE: ['idle', 'IDLE', '#788699FF'],
    CANCELED: ['cancelled', 'CANCEL', '#FFB547FF'],
    CANCELLED: ['cancelled', 'CANCEL', '#FFB547FF']
  };
  const [kind, label, color] = hasError ? ['error', 'ERROR', '#FF5268FF'] : (map[raw] || ['unknown', 'UNKNOWN', '#788699FF']);
  return {
    kind, label, color, rawState: raw,
    percent: finite(report.mc_percent) ? Math.min(100, Math.max(0, Math.round(report.mc_percent))) : null,
    remaining: finite(report.mc_remaining_time) && report.mc_remaining_time >= 0 ? Math.ceil(report.mc_remaining_time) : null,
    layer: finite(report.layer_num) ? report.layer_num : null,
    totalLayers: finite(report.total_layer_num) ? report.total_layer_num : null,
    error: hasError ? String(report.print_error) : null
  };
}
export function duration(minutes) {
  if (minutes === null) return '--';
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return hours ? `${hours}h ${String(rest).padStart(2, '0')}m` : `${rest}m`;
}
