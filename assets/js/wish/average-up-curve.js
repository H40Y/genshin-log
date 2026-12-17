'use strict';

GenshinLog.wishCharts.createCurve = (tooltip) => {
  const { getAverageUpCurveStats, getAverageUpCurveTrend, range } = GenshinLog.wishCharts;
  const axisPadding = 20;
  const {
    navigatorHeight, navigatorPadding, navigatorMarkerRadius, getAverageUpPointRatio,
    getNavigatorLayout, getSelection, getInitialRange, getMinimumRange, remapRange, resizeRange, moveRange,
  } = range;

  function createAverageUpCurveStats(points) {
    const stats = getAverageUpCurveStats(points);
    const trend = getAverageUpCurveTrend(points);
    const node = document.createElement('div');
    node.className = 'average-up-curve-stats';
    [
      ['最低', stats.min],
      ['最高', stats.max],
    ].forEach(([label, value]) => {
      const item = document.createElement('div');
      item.className = 'average-up-curve-stat';
      item.innerHTML = `<span>${label}</span>${value.toFixed(2)} 抽`;
      node.appendChild(item);
    });

    const trendItem = document.createElement('div');
    trendItem.className = `average-up-curve-stat average-up-curve-trend ${trend.className}`;
    trendItem.innerHTML = `<span>趋势</span>${trend.symbol}`;
    trendItem.title = trend.label;
    node.appendChild(trendItem);
    return node;
  }

  function createAverageUpCurveSvg(series, options = {}) {
    const { mini = false, chartWidth, selection } = options;
    const width = Math.max(360, Math.round(chartWidth));
    const height = mini ? navigatorHeight : 260;
    const pad = mini ? navigatorPadding : { top: 18, right: 16, bottom: 18, left: 36 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const expectedAverage = mini ? null : series.expectedAverage;
    let { min, max } = series.stats;
    if (expectedAverage !== null) {
      min = Math.min(min, expectedAverage);
      max = Math.max(max, expectedAverage);
    }
    const yMin = Math.max(0, Math.floor((min - axisPadding) / 10) * 10);
    const yMax = Math.ceil((max + axisPadding) / 10) * 10;
    const yRange = Math.max(1, yMax - yMin);
    const { start, end } = selection?.dataRange ?? { start: 0, end: 1 };
    const visiblePoints = selection?.visiblePoints ?? series.points;
    const linePoints = selection?.linePoints ?? series.points;
    const xFor = (index) => {
      if (series.points.length === 1) return pad.left + plotWidth / 2;
      const ratio = getAverageUpPointRatio(series.points, index);
      return pad.left + ((ratio - start) / Math.max(0.01, end - start)) * plotWidth;
    };
    const renderXFor = (index) => {
      const x = xFor(index);
      return mini ? x : Math.min(width - pad.right, Math.max(pad.left, x));
    };
    const yFor = (value) => pad.top + plotHeight - ((value - yMin) / yRange) * plotHeight;
    const yTicks = mini ? [] : [...new Set([yMin, (yMin + yMax) / 2, yMax])];
    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('class', mini ? 'average-up-curve-navigator-svg' : 'average-up-curve-svg');
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${series.label}平均 UP 抽数变化曲线`);

    yTicks.forEach((tick) => {
      const y = yFor(tick);
      const line = document.createElementNS(svgNs, 'line');
      line.setAttribute('class', 'average-up-curve-grid');
      line.setAttribute('x1', pad.left);
      line.setAttribute('x2', width - pad.right);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      svg.appendChild(line);

      const label = document.createElementNS(svgNs, 'text');
      label.setAttribute('class', 'average-up-curve-axis-label');
      label.setAttribute('x', pad.left - 12);
      label.setAttribute('y', y + 4);
      label.setAttribute('text-anchor', 'end');
      label.textContent = String(Math.round(tick));
      svg.appendChild(label);
    });

    if (expectedAverage !== null) {
      const expectedY = yFor(expectedAverage);
      const expectedLine = document.createElementNS(svgNs, 'line');
      expectedLine.setAttribute('class', 'average-up-curve-expected-line');
      expectedLine.setAttribute('x1', pad.left);
      expectedLine.setAttribute('x2', width - pad.right);
      expectedLine.setAttribute('y1', expectedY);
      expectedLine.setAttribute('y2', expectedY);
      svg.appendChild(expectedLine);

      const expectedLabel = document.createElementNS(svgNs, 'text');
      expectedLabel.setAttribute('class', 'average-up-curve-expected-label');
      expectedLabel.setAttribute('x', width - pad.right - 4);
      expectedLabel.setAttribute('y', Math.max(pad.top + 12, expectedY - 6));
      expectedLabel.setAttribute('text-anchor', 'end');
      expectedLabel.textContent = `期望 ${expectedAverage.toFixed(2)}`;
      svg.appendChild(expectedLabel);
    }

    const polyline = document.createElementNS(svgNs, 'polyline');
    polyline.setAttribute('class', `average-up-curve-line ${series.className}`);
    polyline.setAttribute(
      'points',
      linePoints.map((point) => `${renderXFor(point.index)},${yFor(point.average)}`).join(' '),
    );
    svg.appendChild(polyline);

    visiblePoints.forEach((point) => {
      const cx = renderXFor(point.index);
      const cy = yFor(point.average);
      const circle = document.createElementNS(svgNs, 'circle');
      circle.setAttribute('class', `average-up-curve-point ${series.className}`);
      circle.setAttribute('cx', cx);
      circle.setAttribute('cy', cy);
      circle.setAttribute('r', mini ? navigatorMarkerRadius : 4);
      svg.appendChild(circle);

      if (!mini) {
        const hitArea = document.createElementNS(svgNs, 'circle');
        hitArea.setAttribute('class', 'average-up-curve-hit-area');
        hitArea.setAttribute('cx', cx);
        hitArea.setAttribute('cy', cy);
        hitArea.setAttribute('r', 12);
        tooltip.bind(hitArea, () => [[
          'timeline-tooltip-line average-up-curve-tooltip-value', `${point.average.toFixed(2)} 抽`,
        ]]);
        svg.appendChild(hitArea);
      }
    });

    return svg;
  }

  function createAverageUpCurveTrack(inputSeries) {
    const series = { ...inputSeries, stats: getAverageUpCurveStats(inputSeries.points) };
    const track = document.createElement('div');
    track.className = 'average-up-curve-track';
    const header = document.createElement('div');
    header.className = 'average-up-curve-track-header';
    const title = document.createElement('div');
    title.className = 'average-up-curve-track-title';
    title.textContent = series.label;
    let statsNode = createAverageUpCurveStats(series.points);
    header.append(title, statsNode);

    const viewport = document.createElement('div');
    viewport.className = 'average-up-curve-viewport';
    const navigator = document.createElement('div');
    navigator.className = 'average-up-curve-navigator';
    const thumb = document.createElement('div');
    thumb.className = 'average-up-curve-navigator-thumb';
    const leftHandle = document.createElement('span');
    leftHandle.className = 'average-up-curve-navigator-handle average-up-curve-navigator-handle-left';
    const rightHandle = document.createElement('span');
    rightHandle.className = 'average-up-curve-navigator-handle average-up-curve-navigator-handle-right';
    thumb.append(leftHandle, rightHandle);
    navigator.appendChild(thumb);
    track.append(header, viewport, navigator);

    let active = false;
    let frame = null;
    let layout;
    let selectionRange;
    let width = 0;
    let miniWidth = 0;
    let miniHeight = 0;
    let rangeChanged = true;
    let drag = null;

    function syncThumb() {
      const { start, end } = selectionRange;
      thumb.style.left = `${start * 100}%`;
      thumb.style.width = `${(end - start) * 100}%`;
    }

    function measureNavigator() {
      const nextWidth = navigator.clientWidth;
      const nextHeight = navigator.clientHeight;
      if (!nextWidth || !nextHeight || (nextWidth === miniWidth && nextHeight === miniHeight)) return;
      const next = getNavigatorLayout(nextWidth, nextHeight);
      selectionRange = layout
        ? remapRange(selectionRange, layout, next, getMinimumRange(series.points, next))
        : getInitialRange(series.points, next);
      layout = next;
      if (nextWidth !== miniWidth) {
        // Keep the thumb and handles attached while an active pointer is captured.
        navigator.querySelector('svg')?.remove();
        navigator.prepend(createAverageUpCurveSvg(series, { mini: true, chartWidth: nextWidth }));
      }
      miniWidth = nextWidth;
      miniHeight = nextHeight;
      rangeChanged = true;
    }

    function renderFrame() {
      frame = null;
      const nextWidth = viewport.clientWidth;
      if (!active || !nextWidth) return;
      measureNavigator();
      if (!layout || (!rangeChanged && width === nextWidth)) return;
      width = nextWidth;
      rangeChanged = false;
      syncThumb();
      const selection = getSelection(series.points, selectionRange, layout);
      const points = selection.visiblePoints.length ? selection.visiblePoints : series.points;
      const nextStats = createAverageUpCurveStats(points);
      statsNode.replaceWith(nextStats);
      statsNode = nextStats;
      tooltip.hideWithin(viewport);
      viewport.replaceChildren(createAverageUpCurveSvg(series, { chartWidth: width, selection }));
    }

    function scheduleRender() {
      if (active && frame === null) frame = requestAnimationFrame(renderFrame);
    }

    function setRange(next) {
      if (selectionRange.start === next.start && selectionRange.end === next.end) return;
      selectionRange = next;
      rangeChanged = true;
      scheduleRender();
    }

    const ratioAt = (event) => range.pointerRatio(event.clientX, navigator.getBoundingClientRect());

    function applyDrag(event) {
      if (event.pointerId !== drag?.id) return;
      const ratio = ratioAt(event);
      const next = drag.side
        ? resizeRange(selectionRange, drag.side, ratio, getMinimumRange(series.points, layout))
        : moveRange(selectionRange, ratio - drag.offset);
      setRange(next);
    }

    function releaseDrag() {
      if (!drag) return;
      const { id } = drag;
      drag = null;
      if (navigator.hasPointerCapture(id)) navigator.releasePointerCapture(id);
    }

    function endDrag(event) {
      if (event.pointerId !== drag?.id) return;
      if (event.type === 'pointerup') applyDrag(event);
      releaseDrag();
    }

    navigator.addEventListener('pointerdown', (event) => {
      if (!active || drag || event.button !== 0) return;
      if (!layout) measureNavigator();
      if (!layout) return;
      event.preventDefault();
      tooltip.hide();
      const ratio = ratioAt(event);
      if (!thumb.contains(event.target)) {
        setRange(moveRange(selectionRange, ratio));
        return;
      }
      const side = event.target === leftHandle ? 'left' : event.target === rightHandle ? 'right' : null;
      const center = (selectionRange.start + selectionRange.end) / 2;
      navigator.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, side, offset: ratio - center };
      if (side) applyDrag(event);
    });

    navigator.addEventListener('pointermove', applyDrag);
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      navigator.addEventListener(event, endDrag);
    }

    const observer = new ResizeObserver(scheduleRender);
    return {
      node: track,
      show() {
        active = true;
        observer.observe(viewport);
        observer.observe(navigator);
        scheduleRender();
      },
      hide() {
        active = false;
        releaseDrag();
        observer.disconnect();
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
      },
    };
  }

  function createAverageUpCurveChart(seriesList) {
    const chart = document.createElement('div');
    chart.className = 'average-up-curve';

    const header = document.createElement('div');
    header.className = 'timeline-track-header';
    header.textContent = '平均 UP 抽数';

    const content = document.createElement('div');
    content.className = 'average-up-curve-content';

    const tracks = seriesList.filter(({ points }) => points.length).map(createAverageUpCurveTrack);
    if (!tracks.length) {
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = '暂无可展示的 UP 记录';
      content.appendChild(empty);
    }
    content.append(...tracks.map(({ node }) => node));
    chart.append(header, content);

    return {
      node: chart,
      show() { tracks.forEach((track) => track.show()); },
      hide() { tracks.forEach((track) => track.hide()); },
    };
  }

  return createAverageUpCurveChart;
};
