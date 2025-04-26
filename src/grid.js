function calculateGridSpacing(zoom) {
    const base = Math.pow(10, Math.floor(Math.log10(zoom)));
    return base;
}

function generateTicks(min, max, spacing, maxNum){
    const iMin = Math.ceil(min/spacing);
    const iMax = Math.ceil(max/spacing);
    const iSpacing = Math.max(1, Math.ceil((iMax - iMin) / maxNum));
    const iPhase = iMin % iSpacing;
    const ticks = [];
    for (let i = iMin - iPhase; i < iMax; i += iSpacing) {
        ticks.push(i * spacing);
    }
    return ticks;
}

export function drawGrid(gridCtx, {containerWidth, containerHeight, viewParams}){
  gridCtx.clearRect(0, 0, containerWidth, containerHeight);

  const spacing = calculateGridSpacing(viewParams.zoom);
  gridCtx.strokeStyle = 'rgba(255,255,255,0.2)';
  gridCtx.beginPath();

  gridCtx.font = '10px monospace';
  gridCtx.fillStyle = 'rgba(255,255,255,0.5)';
  gridCtx.textAlign = 'center';
  gridCtx.textBaseline = 'top';

  const aspect = containerWidth / containerHeight;
  const viewWidth = 2 * viewParams.zoom * aspect;
  const viewHeight = 2 * viewParams.zoom;

  const left = viewParams.offsetX - viewWidth / 2;
  const right = viewParams.offsetX + viewWidth / 2;
  const top = viewParams.offsetY - viewHeight / 2;
  const bottom = viewParams.offsetY + viewHeight / 2;

  function complexToScreen(x, y) {
    let uv = {
        x: (x - viewParams.offsetX) / viewParams.zoom,
        y: -(y - viewParams.offsetY) / viewParams.zoom,
    };

    uv.x /= aspect;

    const screen = {
        x: (uv.x + 1.0) * 0.5 * containerWidth,
        y: (uv.y + 1.0) * 0.5 * containerHeight
    };
    return screen;
  }

  const drawLine = (p, dx, dy) => {
    gridCtx.moveTo(p.x, p.y);
    gridCtx.lineTo(p.x + dx, p.y + dy);
  }

  function formatNumber(num) {
      const abs = Math.round(Math.abs(num) * 1e8) / 1e8;
      const sign = num < 0 ? "-" : "";

      const raw = abs.toString();
      if (raw.replace('.', '').length <= 5) {
          return sign + raw;
      }

      let exp = abs.toExponential(5);
      exp = exp.replace("e+", "e").replace(/(\.\d*?)0+(?=e|$)/, "$1").replace(/\.e/, "e");

      return sign + exp;
  }

  for (let x of generateTicks(left, right, spacing, 5)) {
    const p = complexToScreen(x, bottom);
    drawLine(p, 0, 15);
    gridCtx.fillText(formatNumber(x), p.x, 20);
  }

  gridCtx.textAlign = 'left';
  gridCtx.textBaseline = 'middle';

  for (let y of generateTicks(top, bottom, spacing, 5)) {
    const p = complexToScreen(left, y);
    drawLine(p, 15, 0);
    gridCtx.fillText(formatNumber(y), 20, p.y);
  }

  gridCtx.stroke();
}
