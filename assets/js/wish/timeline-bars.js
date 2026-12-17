'use strict';

GenshinLog.wishCharts.createBars = (tooltip) => {
  function formatTimelineVersionLabel(pullVersion) {
    if (!pullVersion?.label) return '未标注版本';
    const group = String(pullVersion.group ?? '');
    const parts = group.split('.');
    const patch = parts[parts.length - 1] ?? '';
    const phase = patch === '5' ? '下' : '上';
    return `${pullVersion.label} ${phase}`;
  }

  function bindSegmentTooltip(node, item, cost) {
    tooltip.bind(node, () => [
      ['timeline-tooltip-title', item.itemName],
      ['timeline-tooltip-line', `${formatTimelineVersionLabel(item.pullVersion)} ｜ ${cost} 抽`],
    ]);
  }

  function createTimelineBar(eventData, maxCost, options = {}) {
    const { hideValue = false } = options;

    const barWrap = document.createElement('div');
    barWrap.className = hideValue ? 'timeline-bar-wrap timeline-bar-wrap-compact' : 'timeline-bar-wrap';

    const barOuter = document.createElement('div');
    barOuter.className = 'timeline-bar-outer';

    const bar = document.createElement('div');
    bar.className = 'timeline-bar';
    const height = maxCost > 0 ? Math.max(12, (eventData.cost / maxCost) * 180) : 12;
    bar.style.height = `${height}px`;

    const upSegment = document.createElement('div');
    upSegment.className = 'timeline-bar-segment timeline-bar-segment-up';
    upSegment.style.flexGrow = String(eventData.upCost);
    bindSegmentTooltip(upSegment, eventData.item, eventData.upCost);
    bar.appendChild(upSegment);

    if (eventData.precedingOffBanner) {
      const offBannerSegment = document.createElement('div');
      offBannerSegment.className = 'timeline-bar-segment timeline-bar-segment-off-banner';
      offBannerSegment.style.flexGrow = String(eventData.precedingOffBanner.cost);
      bindSegmentTooltip(offBannerSegment, eventData.precedingOffBanner.item, eventData.precedingOffBanner.cost);
      bar.appendChild(offBannerSegment);

      const marker = document.createElement('span');
      marker.className = 'timeline-bar-marker timeline-bar-marker-off-banner';
      marker.textContent = '歪';
      barOuter.appendChild(marker);
    }

    if (eventData.capturingRadiance) {
      const marker = document.createElement('span');
      marker.className = 'timeline-bar-marker timeline-bar-marker-capturing-radiance';
      marker.textContent = '捕';
      barOuter.appendChild(marker);
    }

    barOuter.appendChild(bar);

    const value = document.createElement('div');
    value.className = hideValue ? 'timeline-bar-value timeline-bar-value-placeholder' : 'timeline-bar-value';
    value.textContent = hideValue ? '' : String(eventData.cost);

    barWrap.append(value, barOuter);
    return barWrap;
  }

  function buildTimelineEventRuns(events) {
    const runs = [];
    let index = 0;

    while (index < events.length) {
      const current = events[index];
      const name = current.item?.itemName ?? '';
      let end = index + 1;

      while (end < events.length && (events[end].item?.itemName ?? '') === name) {
        end += 1;
      }

      const runEvents = events.slice(index, end);
      const totalCost = runEvents.reduce((sum, eventData) => sum + (eventData.cost ?? 0), 0);

      runs.push({
        count: end - index,
        events: runEvents,
        totalCost,
      });

      index = end;
    }

    return runs;
  }

  function createTimelineEventGroup(run, maxCost) {
    const shouldHighlight = run.count >= 2;
    const node = document.createElement('div');
    node.className = shouldHighlight ? 'timeline-event-group timeline-event-group-highlight' : 'timeline-event-group';

    if (shouldHighlight) {
      const badge = document.createElement('div');
      badge.className = 'timeline-event-group-count';
      badge.textContent = `${run.totalCost}`;
      node.appendChild(badge);
    }

    const barsRow = document.createElement('div');
    barsRow.className = 'timeline-event-group-bars';
    run.events.forEach((eventData) => {
      barsRow.appendChild(createTimelineBar(eventData, maxCost, { hideValue: shouldHighlight }));
    });

    node.appendChild(barsRow);
    return node;
  }

  function createTimelineTrack(title, versionGroups, maxCost) {
    const track = document.createElement('div');
    track.className = 'timeline-track';

    const header = document.createElement('div');
    header.className = 'timeline-track-header';
    header.textContent = title;

    const content = document.createElement('div');
    content.className = 'timeline-track-content';

    if (!versionGroups.length) {
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = '暂无可展示的 UP 记录';
      content.appendChild(empty);
    } else {
      versionGroups.forEach((group) => {
        const versionColumn = document.createElement('div');
        versionColumn.className = 'timeline-version-column';

        const versionBlock = document.createElement('div');
        versionBlock.className = 'timeline-version-block';

        const bars = document.createElement('div');
        bars.className = 'timeline-version-bars';
        buildTimelineEventRuns(group.events).forEach((run) => {
          bars.appendChild(createTimelineEventGroup(run, maxCost));
        });

        const label = document.createElement('div');
        label.className = 'timeline-version-label';
        label.textContent = group.versionLabel;

        versionBlock.appendChild(bars);
        versionColumn.append(versionBlock, label);
        content.appendChild(versionColumn);
      });
    }

    track.append(header, content);
    return { node: track, ...followLatest(content) };
  }

  function followLatest(content) {
    let frame = null;
    let max = 0;
    let endGap = 0;
    let appliedLeft = 0;
    let preferredLeft = null;

    const maxScrollLeft = () => Math.max(0, content.scrollWidth - content.clientWidth);
    function recordScroll() {
      const left = content.scrollLeft;
      if (maxScrollLeft() !== max || left === appliedLeft) return;
      appliedLeft = left;
      preferredLeft = max - left <= endGap + 2 ? null : left;
      tooltip.hide();
    }

    function syncScroll() {
      frame = null;
      if (!content.clientWidth) return;
      max = maxScrollLeft();
      content.scrollLeft = Math.min(preferredLeft ?? max, max);
      appliedLeft = content.scrollLeft;
      // Classic scrollbar gutters can affect scrollWidth and the actual scroll limit differently.
      if (preferredLeft === null) endGap = max - appliedLeft;
    }

    const observer = new ResizeObserver(() => {
      if (frame === null) frame = requestAnimationFrame(syncScroll);
    });

    return {
      show() {
        content.addEventListener('scroll', recordScroll, { passive: true });
        observer.observe(content);
        for (const column of content.children) observer.observe(column);
        syncScroll();
      },
      hide() {
        recordScroll();
        content.removeEventListener('scroll', recordScroll);
        observer.disconnect();
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
      },
    };
  }

  return createTimelineTrack;
};
