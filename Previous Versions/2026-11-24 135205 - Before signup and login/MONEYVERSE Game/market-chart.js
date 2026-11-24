function drawMarketChart(canvas, points, formatTime) {
  const ctx = canvas.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!ctx || !width || !height || !points.length) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const prices = points.map(point => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const cushion = Math.max(2, (max - min) * 0.12);
  const roughStep = Math.max(1, (max - min + 2 * cushion) / 4);
  const unit = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 5, 10].find(multiplier => multiplier * unit >= roughStep) * unit;
  const low = Math.max(0, Math.floor((min - cushion) / step) * step);
  const high = Math.ceil((max + cushion) / step) * step;
  const priceLabel = price => `$${(price / 100).toFixed(step >= 100 ? 0 : 2)}`;
  ctx.font = '11px system-ui, sans-serif';
  const margin = { left: Math.max(50, Math.ceil(ctx.measureText(priceLabel(high)).width) + 12), right: 20, top: 12, bottom: 25 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const first = points[0];
  const last = points.at(-1);
  const gameOpening = points.find(point => point.month === 0);
  const position = point => point.time ?? point.day ?? point.month;
  const span = Math.max(1, position(last) - position(first));
  const x = point => margin.left + (position(point) - position(first)) * plotWidth / span;
  const y = price => margin.top + (high - price) * plotHeight / (high - low);
  const bottom = y(low);

  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let price = low; price <= high; price += step) {
    const line = y(price);
    ctx.strokeStyle = '#dbe5d9';
    ctx.beginPath();
    ctx.moveTo(margin.left, line);
    ctx.lineTo(width - margin.right, line);
    ctx.stroke();
    ctx.fillStyle = '#526258';
    ctx.fillText(priceLabel(price), margin.left - 8, line);
  }

  ctx.textAlign = 'center';
  if (gameOpening) {
    const labels = points.filter(point => point.month % 12 === 0);
    if (x(last) - x(labels.at(-1)) >= 38) labels.push(last);
    for (const point of labels) ctx.fillText(formatTime(point), x(point), bottom + 14);
  } else {
    const labelStride = Math.max(1, Math.ceil((points.length - 1) / Math.max(1, Math.floor(plotWidth / 46))));
    for (const [index, point] of points.entries()) {
      if (point !== last && index % labelStride !== 0) continue;
      if (point !== first && point !== last && x(last) - x(point) < 34) continue;
      ctx.fillText(formatTime(point), x(point), bottom + 14);
    }
  }

  // Leave gaps where an older save has no recorded closing price.
  const series = [[first]];
  for (const point of points.slice(1)) {
    const group = series.at(-1);
    if (gameOpening && point.month - group.at(-1).month > 1) series.push([point]);
    else group.push(point);
  }

  for (const group of series) {
    if (group.length < 2) continue;
    const start = group[0];
    const end = group.at(-1);
    ctx.beginPath();
    ctx.moveTo(x(start), bottom);
    for (const point of group) ctx.lineTo(x(point), y(point.price));
    ctx.lineTo(x(end), bottom);
    ctx.closePath();
    ctx.fillStyle = '#deecd9';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x(start), y(start.price));
    for (const point of group.slice(1)) ctx.lineTo(x(point), y(point.price));
    ctx.strokeStyle = '#256449';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  if (gameOpening && gameOpening !== last) {
    ctx.beginPath();
    ctx.strokeStyle = '#769384';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.moveTo(x(gameOpening), margin.top);
    ctx.lineTo(x(gameOpening), bottom);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const radius = points.length > 20 ? 1.5 : 3.5;
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(x(point), y(point.price), radius, 0, Math.PI * 2);
    ctx.fillStyle = '#256449';
    ctx.fill();
  }
}
