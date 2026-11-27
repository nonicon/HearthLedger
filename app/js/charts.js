// HearthLedger charts — hand-drawn SVG, no library.
// Each function takes plain data and returns an SVG string. The donut
// shows spending by category, the bars compare income with spending
// across months, and the line traces spending over time.

const CHART_COLORS = [
  '#1f4d3a', '#7a9a4d', '#2f6f8f', '#c96f4a', '#d9a441', '#8a6fb8',
  '#b3402e', '#4a7a96', '#3d7a5c', '#a87b4f', '#c25e8a',
];

function colorFor(index) {
  return CHART_COLORS[index % CHART_COLORS.length];
}

// Donut: parts = [{label, value, color}], settings for money labels.
// Zero and negative parts are skipped.
function donutSVG(parts, size, settings) {
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.value), 0);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  if (total <= 0) {
    return '<svg class="chart-svg" viewBox="0 0 160 160" width="' + size + '" height="' + size + '" role="img" aria-label="No spending in this period">'
      + '<circle cx="80" cy="80" r="' + radius + '" fill="none" stroke="#e3dac8" stroke-width="26"/>'
      + '<text x="80" y="84" text-anchor="middle" font-size="13" fill="#5b6a60">No data</text></svg>';
  }
  let offset = 0;
  let circles = '';
  parts.forEach((part) => {
    if (part.value <= 0) return;
    const frac = part.value / total;
    const dash = frac * circumference;
    circles += '<circle cx="80" cy="80" r="' + radius + '" fill="none" stroke="' + part.color
      + '" stroke-width="26" stroke-dasharray="' + dash.toFixed(2) + ' ' + (circumference - dash).toFixed(2)
      + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 80 80)"/>';
    offset += dash;
  });
  return '<svg class="chart-svg" viewBox="0 0 160 160" width="' + size + '" height="' + size + '" role="img" aria-label="Spending by category donut chart">'
    + circles
    + '<text x="80" y="76" text-anchor="middle" font-size="12" fill="#5b6a60">Total spent</text>'
    + '<text x="80" y="96" text-anchor="middle" font-size="15" font-weight="700" fill="#16382a">' + moneyShort(total, settings || { currency: 'USD' }) + '</text>'
    + '</svg>';
}

// Grouped bars: series = [{label, income, spending}], settings for money labels.
function barsSVG(series, settings) {
  const width = 640;
  const height = 260;
  const padLeft = 52;
  const padBottom = 30;
  const padTop = 16;
  const max = Math.max(1, ...series.map((s) => Math.max(s.income, s.spending)));
  const innerW = width - padLeft - 16;
  const innerH = height - padTop - padBottom;
  const groupW = innerW / series.length;
  const barW = Math.min(26, groupW / 3);
  let bars = '';
  series.forEach((s, i) => {
    const cx = padLeft + groupW * i + groupW / 2;
    const incomeH = (s.income / max) * innerH;
    const spendH = (s.spending / max) * innerH;
    bars += '<rect x="' + (cx - barW - 3).toFixed(1) + '" y="' + (padTop + innerH - incomeH).toFixed(1)
      + '" width="' + barW + '" height="' + incomeH.toFixed(1) + '" rx="3" fill="#1f4d3a"><title>Income ' + s.label + ': ' + money(s.income, settings) + '</title></rect>';
    bars += '<rect x="' + (cx + 3).toFixed(1) + '" y="' + (padTop + innerH - spendH).toFixed(1)
      + '" width="' + barW + '" height="' + spendH.toFixed(1) + '" rx="3" fill="#c96f4a"><title>Spending ' + s.label + ': ' + money(s.spending, settings) + '</title></rect>';
    bars += '<text x="' + cx.toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" font-size="12" fill="#5b6a60">' + s.label + '</text>';
  });
  const gridlines = [0.25, 0.5, 0.75, 1].map((f) => {
    const y = padTop + innerH * (1 - f);
    return '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - 16) + '" y2="' + y.toFixed(1)
      + '" stroke="#e3dac8" stroke-width="1"/><text x="' + (padLeft - 6) + '" y="' + (y + 4).toFixed(1)
      + '" text-anchor="end" font-size="11" fill="#5b6a60">' + moneyShort(max * f, settings) + '</text>';
  }).join('');
  return '<svg class="chart-svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Income versus spending by month">'
    + gridlines + bars
    + '<line x1="' + padLeft + '" y1="' + (padTop + innerH) + '" x2="' + (width - 16) + '" y2="' + (padTop + innerH) + '" stroke="#c9bda2" stroke-width="1"/>'
    + '</svg>';
}

// Line chart: points = [{label, value}], single series with dots.
function lineSVG(points, settings) {
  const width = 640;
  const height = 240;
  const padLeft = 52;
  const padBottom = 30;
  const padTop = 18;
  const values = points.map((p) => p.value);
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const innerW = width - padLeft - 16;
  const innerH = height - padTop - padBottom;
  const span = max - min || 1;
  const xAt = (i) => padLeft + (points.length === 1 ? innerW / 2 : (innerW * i) / (points.length - 1));
  const yAt = (v) => padTop + innerH * (1 - (v - min) / span);
  const line = points.map((p, i) => (i === 0 ? 'M' : 'L') + xAt(i).toFixed(1) + ' ' + yAt(p.value).toFixed(1)).join(' ');
  const dots = points.map((p, i) =>
    '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(p.value).toFixed(1) + '" r="4.5" fill="#1f4d3a"><title>' + p.label + ': ' + money(p.value, settings) + '</title></circle>'
    + '<text x="' + xAt(i).toFixed(1) + '" y="' + (yAt(p.value) - 10).toFixed(1) + '" text-anchor="middle" font-size="11" fill="#243029">' + moneyShort(p.value, settings) + '</text>'
    + '<text x="' + xAt(i).toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" font-size="12" fill="#5b6a60">' + p.label + '</text>').join('');
  const gridlines = [0, 0.5, 1].map((f) => {
    const y = padTop + innerH * (1 - f);
    return '<line x1="' + padLeft + '" y1="' + y.toFixed(1) + '" x2="' + (width - 16) + '" y2="' + y.toFixed(1) + '" stroke="#e3dac8" stroke-width="1"/>';
  }).join('');
  return '<svg class="chart-svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Spending trend line chart">'
    + gridlines
    + '<path d="' + line + '" fill="none" stroke="#1f4d3a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    + dots + '</svg>';
}
