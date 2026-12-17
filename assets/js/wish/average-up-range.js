'use strict';

GenshinLog.wishCharts.range = (() => {
  const { epsilon } = GenshinLog.wishCharts;
  const navigatorHeight = 54;
  const navigatorPadding = { top: 8, right: 12, bottom: 8, left: 12 };
  const navigatorMarkerRadius = 2.5;
  const minimumPoints = 5;
  const defaultPoints = 10;

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

  function getAverageUpPointRatio(points, index) {
    return points.length <= 1 ? 0.5 : (index - 1) / (points.length - 1);
  }

  function getAverageUpVisiblePoints(points, rangeStart, rangeEnd) {
    if (points.length <= 1) return points;

    const start = Math.min(rangeStart, rangeEnd);
    const end = Math.max(rangeStart, rangeEnd);
    const intervals = points.length - 1;
    const first = clamp(Math.ceil((start - epsilon) * intervals), 0, points.length);
    const last = clamp(Math.floor((end + epsilon) * intervals) + 1, 0, points.length);
    return points.slice(first, last);
  }

  function getNavigatorLayout(width, height) {
    const viewBoxWidth = Math.max(360, width);
    const scale = Math.min(width / viewBoxWidth, height / navigatorHeight);
    const offsetX = (width - viewBoxWidth * scale) / 2;
    return {
      width,
      scale,
      plotStart: offsetX + navigatorPadding.left * scale,
      plotWidth: Math.max(1, (viewBoxWidth - navigatorPadding.left - navigatorPadding.right) * scale),
    };
  }

  function toDataRatio(ratio, { width, plotStart, plotWidth }) {
    return (ratio * width - plotStart) / plotWidth;
  }

  function toNavigatorRatio(ratio, { width, plotStart, plotWidth }) {
    return clamp((plotStart + ratio * plotWidth) / width);
  }

  function getMinimumRange(points, layout) {
    if (points.length <= minimumPoints) return 1;
    const minDataRange = (minimumPoints - 1) / (points.length - 1);
    return minDataRange * layout.plotWidth / layout.width;
  }

  function getInitialRange(points, layout) {
    const end = 1;
    if (points.length <= defaultPoints) return { start: 0, end };
    const firstRatio = getAverageUpPointRatio(points, points.length - defaultPoints + 1);
    const start = Math.min(toNavigatorRatio(firstRatio, layout), end - getMinimumRange(points, layout));
    return { start, end };
  }

  function normalizeRange(start, end) {
    return { start: start <= epsilon ? 0 : start, end: 1 - end <= epsilon ? 1 : end };
  }

  function moveRange({ start, end }, center) {
    const length = end - start;
    const left = clamp(center - length / 2, 0, 1 - length);
    return normalizeRange(left, left + length);
  }

  function resizeRange({ start, end }, side, ratio, minimumRange) {
    return side === 'left'
      ? normalizeRange(clamp(ratio, 0, Math.max(0, end - minimumRange)), end)
      : normalizeRange(start, clamp(ratio, Math.min(1, start + minimumRange), 1));
  }

  function getMarkerOverlap(layout) {
    return (navigatorMarkerRadius + 1) * layout.scale / layout.plotWidth;
  }

  function remapRange({ start, end }, previousLayout, layout, minimumRange) {
    // Preserve the marker-inclusive selection when the miniature changes scale.
    const overlapChange = getMarkerOverlap(layout) - getMarkerOverlap(previousLayout);
    const left = start === 0 ? 0 : toNavigatorRatio(toDataRatio(start, previousLayout) + overlapChange, layout);
    const right = end === 1 ? 1 : toNavigatorRatio(toDataRatio(end, previousLayout) - overlapChange, layout);
    if (left < right) return normalizeRange(left, right);
    // A narrow navigator may have markers wider than the previous plotted window.
    const center = toNavigatorRatio(toDataRatio((start + end) / 2, previousLayout), layout);
    return moveRange({ start: 0, end: minimumRange }, center);
  }

  function interpolatePoint(points, ratio) {
    const offset = ratio * (points.length - 1);
    const left = Math.floor(offset);
    const right = Math.ceil(offset);
    const a = points[left].average;
    const b = points[right].average;
    return { index: 1 + offset, average: a + (b - a) * (offset - left) };
  }

  function getSelection(points, { start, end }, layout) {
    const dataRange = { start: toDataRatio(start, layout), end: toDataRatio(end, layout) };
    // A marker is visible if its outline overlaps the selection.
    const markerOverlap = getMarkerOverlap(layout);
    const first = dataRange.start - markerOverlap;
    const last = dataRange.end + markerOverlap;
    const visiblePoints = getAverageUpVisiblePoints(points, first, last);
    if (points.length <= 1) return { dataRange, visiblePoints, linePoints: visiblePoints };

    const linePoints = [...visiblePoints];
    if (first <= 1 && last >= 0) {
      if (first > 0) linePoints.unshift(interpolatePoint(points, first));
      if (last < 1) linePoints.push(interpolatePoint(points, last));
    }
    return { dataRange, visiblePoints, linePoints };
  }

  function pointerRatio(clientX, { left, width }) {
    return width > 0 ? clamp((clientX - left) / width) : 0;
  }

  return {
    navigatorHeight, navigatorPadding, navigatorMarkerRadius, getAverageUpPointRatio, getAverageUpVisiblePoints,
    getNavigatorLayout, toDataRatio, toNavigatorRatio, getInitialRange, getMinimumRange, getSelection,
    moveRange, resizeRange, remapRange, pointerRatio,
  };
})();
