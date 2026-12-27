function csvCell(value) {
  const text = String(value ?? '');
  return '"' + text.replace(/"/gu, '""') + '"';
}

function downloadText(name, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportResultsCsv(runs) {
  const columns = ['Date', 'Test', 'Language', 'Input layout', 'Difficulty', 'Source', 'Duration seconds', 'WPM', 'Accuracy %', 'Correct keys', 'Errors'];
  const lines = [columns.map(csvCell).join(',')];
  runs.forEach((run) => lines.push([
    new Date(run.date).toISOString(),
    run.label,
    run.languageName || run.language,
    run.inputLabel || 'System keyboard',
    run.difficulty,
    run.sourceTitle || '',
    run.elapsed,
    run.wpm,
    run.accuracy,
    run.correct,
    run.errors,
  ].map(csvCell).join(',')));
  downloadText('typingforge-results.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
}

export function exportResultsJson(runs) {
  downloadText('typingforge-results.json', JSON.stringify({ exportedAt: new Date().toISOString(), results: runs }, null, 2), 'application/json;charset=utf-8');
}

export function exportAnalyticsCsv(runs) {
  const total = runs.length;
  const avgSpeed = total ? Math.round(runs.reduce((sum, run) => sum + (run.wpm || 0), 0) / total) : 0;
  const avgAccuracy = total ? Math.round(runs.reduce((sum, run) => sum + (run.accuracy || 0), 0) / total) : 0;
  const totalTime = runs.reduce((sum, run) => sum + (run.elapsed || 0), 0);
  const best = runs.reduce((max, run) => Math.max(max, run.wpm || 0), 0);
  const lines = [
    ['Metric', 'Value'],
    ['Sessions', total],
    ['Best WPM', best],
    ['Average WPM', avgSpeed],
    ['Average accuracy %', avgAccuracy],
    ['Total practice seconds', totalTime],
    ['Current export date', new Date().toISOString()],
    [],
    ['Date', 'Test', 'Language', 'Input layout', 'Difficulty', 'WPM', 'Accuracy %', 'Errors'],
    ...runs.map((run) => [new Date(run.date).toISOString(), run.label, run.languageName || run.language, run.inputLabel || 'System keyboard', run.difficulty, run.wpm, run.accuracy, run.errors]),
  ];
  downloadText('typingforge-analytics.csv', '\uFEFF' + lines.map((row) => row.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/gu, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export function openResultsPdfReport(runs, { title = 'TypingForge practice report', includeAnalysis = true } = {}) {
  if (!runs.length) return false;
  const ordered = runs.slice().sort((first, second) => new Date(first.date) - new Date(second.date));
  const total = runs.length;
  const averageWpm = Math.round(runs.reduce((sum, run) => sum + (Number(run.wpm) || 0), 0) / total);
  const averageAccuracy = Math.round(runs.reduce((sum, run) => sum + (Number(run.accuracy) || 0), 0) / total);
  const averageErrors = (runs.reduce((sum, run) => sum + (Number(run.errors) || 0), 0) / total).toFixed(1);
  const bestWpm = Math.max(...runs.map((run) => Number(run.wpm) || 0));
  const totalSeconds = runs.reduce((sum, run) => sum + (Number(run.elapsed) || 0), 0);
  const trendDelta = ordered.length > 1 ? (Number(ordered.at(-1).wpm) || 0) - (Number(ordered[0].wpm) || 0) : 0;
  const recommendation = averageAccuracy < 90
    ? 'Build accuracy first: practise at a comfortable pace and reduce repeated errors before increasing speed.'
    : trendDelta < 0
      ? 'Your accuracy is steady. Use short, regular sessions to rebuild speed without rushing.'
      : 'Your accuracy is steady. Keep a regular practice rhythm and gradually add longer sessions.';
  const formatDuration = (seconds) => Math.floor(seconds / 60) + 'm ' + String(seconds % 60).padStart(2, '0') + 's';
  const rows = runs.map((run) => '<tr><td>' +
    escapeHtml(new Date(run.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })) +
    '</td><td><b>' + escapeHtml(run.label || 'Typing test') +
    '</b><small>' + escapeHtml(run.languageName || run.language || '') + ' · ' +
    escapeHtml(run.inputLabel || 'System input') + ' · Level ' + escapeHtml(run.difficulty || 1) +
    '</small></td><td>' + escapeHtml(run.wpm || 0) + ' WPM</td><td>' +
    escapeHtml(run.accuracy || 0) + '%</td><td>' + escapeHtml(run.errors || 0) +
    '</td><td>' + escapeHtml(formatDuration(Number(run.elapsed) || 0)) + '</td></tr>').join('');
  const analysis = includeAnalysis
    ? '<section class="analysis"><h2>Performance analysis</h2><div class="metrics">' +
      '<div><small>Sessions included</small><b>' + total + '</b></div>' +
      '<div><small>Personal best</small><b>' + bestWpm + ' WPM</b></div>' +
      '<div><small>Average speed</small><b>' + averageWpm + ' WPM</b></div>' +
      '<div><small>Average accuracy</small><b>' + averageAccuracy + '%</b></div>' +
      '<div><small>Average errors</small><b>' + averageErrors + '</b></div>' +
      '<div><small>Total practice</small><b>' + escapeHtml(formatDuration(totalSeconds)) + '</b></div></div>' +
      '<p><b>Speed trend:</b> ' + (ordered.length > 1 ? (trendDelta > 0 ? '+' : '') + trendDelta + ' WPM from earliest to latest.' : 'Complete more tests to establish a speed trend.') + '</p>' +
      '<p><b>Practice note:</b> ' + recommendation + '</p></section>'
    : '';
  const printWindow = window.open('', '_blank');
  if (!printWindow) return false;
  printWindow.opener = null;
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escapeHtml(title) + '</title><style>' +
    '*{box-sizing:border-box}body{margin:0;background:#eaf0f6;color:#10233f;font:14px Arial,sans-serif}' +
    'main{max-width:1000px;margin:32px auto;padding:38px;background:#fff;box-shadow:0 8px 28px #25264016}' +
    'header{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;border-bottom:2px solid #1b4c96;padding-bottom:22px}' +
    'h1{font-size:28px;margin:0 0 8px}header p{color:#696b80;margin:0;line-height:1.5}.brand{font-weight:800;color:#1b4c96;letter-spacing:.04em}' +
    'h2{font-size:18px;margin:28px 0 13px}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
    '.metrics div{border:1px solid #e5e6ef;border-radius:10px;padding:14px}.metrics small,.metrics b{display:block}' +
    '.metrics small{color:#72748a;margin-bottom:7px}.metrics b{font-size:20px}.analysis p{line-height:1.55}' +
    'table{width:100%;border-collapse:collapse;margin-top:18px}th{text-align:left;font-size:12px;color:#72748a;background:#eaf0f6;padding:10px 8px}' +
    'td{vertical-align:top;padding:11px 8px;border-bottom:1px solid #e9eaf0;font-size:12px}td small{display:block;margin-top:4px;color:#72748a;line-height:1.4}' +
    'footer{margin-top:24px;padding-top:12px;border-top:1px solid #e5e6ef;color:#77798a;font-size:11px}' +
    '.print{position:fixed;right:22px;top:18px;border:0;border-radius:8px;padding:11px 16px;background:#1b4c96;color:#fff;font-weight:bold;cursor:pointer}' +
    '@media print{body{background:#fff}main{max-width:none;margin:0;padding:0;box-shadow:none}.print{display:none}thead{display:table-header-group}tr{break-inside:avoid}h2{break-after:avoid}}' +
    '@page{size:A4 landscape;margin:14mm}</style></head><body><button class="print" onclick="window.print()">Save as PDF</button>' +
    '<main><header><div><h1>' + escapeHtml(title) + '</h1><p>' + total + ' completed test' + (total === 1 ? '' : 's') +
    ' · Generated ' + escapeHtml(new Date().toLocaleString()) + '</p></div><div class="brand">TypingForge</div></header>' +
    analysis + '<section><h2>Included results</h2><table><thead><tr><th>Date</th><th>Test</th><th>Speed</th><th>Accuracy</th><th>Errors</th><th>Time</th></tr></thead><tbody>' +
    rows + '</tbody></table></section><footer>Report prepared from TypingForge results saved in this browser. Included tests reflect the selection chosen before export.</footer></main>' +
    '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},250)});</script></body></html>';
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
}
