'use strict';

GenshinLog.wishCharts = (() => {
  const epsilon = 0.000001;

  function getUpEvents(history) {
    const events = [];
    let previousUpPullIndex = 0;
    let lastOffBannerItem = null;

    history.forEach((item) => {
      if (item.resultType === 'off-banner') {
        lastOffBannerItem = item;
        return;
      }

      if (item.resultType !== 'up') return;

      const cost = item.pullIndex - previousUpPullIndex;
      const offBannerCost = lastOffBannerItem
        ? lastOffBannerItem.pullIndex - previousUpPullIndex
        : 0;

      events.push({
        item,
        cost,
        upCost: cost - offBannerCost,
        precedingOffBanner: lastOffBannerItem
          ? {
              item: lastOffBannerItem,
              cost: offBannerCost,
            }
          : null,
        capturingRadiance: item.capturingRadiance === true,
      });

      previousUpPullIndex = item.pullIndex;
      lastOffBannerItem = null;
    });

    return events;
  }

  function getAverageUpCurvePoints(events) {
    let totalCost = 0;
    return events.map(({ cost }, offset) => {
      totalCost += cost;
      const index = offset + 1;
      return { index, average: totalCost / index };
    });
  }

  function groupUpEventsByVersion(events, compareVersionGroup) {
    const grouped = new Map();

    events.forEach((eventData) => {
      const versionLabel = eventData.item.pullVersion?.label ?? '未标注版本';
      const versionGroup = eventData.item.pullVersion?.group ?? null;
      const key = `${versionGroup ?? 'null'}::${versionLabel}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          versionLabel,
          versionGroup,
          events: [],
        });
      }
      grouped.get(key).events.push(eventData);
    });

    return [...grouped.values()].sort((a, b) => compareVersionGroup(a.versionGroup, b.versionGroup));
  }

  function getAverageUpCurveStats(points) {
    if (!points.length) return { min: 0, max: 0 };
    let min = points[0].average;
    let max = min;
    for (const { average } of points) {
      min = Math.min(min, average);
      max = Math.max(max, average);
    }
    return { min, max };
  }

  function getAverageUpCurveTrend(points) {
    if (points.length < 2) {
      return { label: '持平', symbol: '→', className: 'average-up-curve-trend-flat' };
    }

    const diff = points[points.length - 1].average - points[0].average;
    if (Math.abs(diff) < epsilon) {
      return { label: '持平', symbol: '→', className: 'average-up-curve-trend-flat' };
    }
    return diff > 0
      ? { label: '上升', symbol: '↑', className: 'average-up-curve-trend-up' }
      : { label: '下降', symbol: '↓', className: 'average-up-curve-trend-down' };
  }

  return { epsilon, getUpEvents, getAverageUpCurvePoints, groupUpEventsByVersion, getAverageUpCurveStats, getAverageUpCurveTrend };
})();
