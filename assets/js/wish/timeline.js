'use strict';

GenshinLog.wish.timeline = (view) => {
  const { root, core } = view;
  const { getUpEvents, getAverageUpCurvePoints, groupUpEventsByVersion, createBars, createCurve } = GenshinLog.wishCharts;
  const tooltip = createTooltip(core.timelineTooltip);
  const createTimelineTrack = createBars(tooltip);
  const createAverageUpCurve = createCurve(tooltip);
  let parts = [];
  let visible = false;

  function createTooltip(node) {
    let owner;

    function move(event) {
      if (node.hidden) return;
      const offset = 16;
      const rect = node.getBoundingClientRect();
      const right = event.clientX + offset;
      const below = event.clientY + offset;
      const left = right + rect.width > window.innerWidth - 12 ? event.clientX - rect.width - offset : right;
      const top = below + rect.height > window.innerHeight - 12 ? event.clientY - rect.height - offset : below;
      node.style.left = `${Math.max(12, left)}px`;
      node.style.top = `${Math.max(12, top)}px`;
    }

    function hide() {
      if (node) node.hidden = true;
      owner = null;
    }

    return {
      bind(target, lines) {
        target.addEventListener('mouseenter', (event) => {
          owner = target;
          node.replaceChildren(...lines().map(([className, textContent]) => {
            const line = document.createElement('div');
            line.className = className;
            line.textContent = textContent;
            return line;
          }));
          node.hidden = false;
          move(event);
        });
        target.addEventListener('mousemove', move);
        target.addEventListener('mouseleave', () => {
          if (owner === target) hide();
        });
      },
      hide,
      hideWithin(container) {
        if (container.contains(owner)) hide();
      },
    };
  }

  function hide() {
    if (!visible) return;
    visible = false;
    tooltip.hide();
    parts.forEach((part) => part.hide());
    root.closest('.viewer-shell').removeEventListener('scroll', tooltip.hide);
    window.removeEventListener('resize', tooltip.hide);
  }

  function show() {
    if (visible || root.hidden) return;
    visible = true;
    parts.forEach((part) => part.show());
    root.closest('.viewer-shell').addEventListener('scroll', tooltip.hide, { passive: true });
    window.addEventListener('resize', tooltip.hide);
  }

  function clear() {
    hide();
    parts = [];
    core.timelineSection.replaceChildren();
  }

  function renderTimeline(data) {
    hide();
    const pools = [
      { label: '角色池', className: 'average-up-curve-character', expectedAverage: 93.45, key: 'limitedCharacter' },
      { label: '武器池', className: 'average-up-curve-weapon', expectedAverage: null, key: 'limitedWeapon' },
    ];
    let maxCost = 0;
    const series = pools.map((pool) => {
      const events = getUpEvents(data.wishData[pool.key].fiveStarHistory || []);
      for (const { cost } of events) maxCost = Math.max(maxCost, cost);
      return { ...pool, events, points: getAverageUpCurvePoints(events) };
    });

    parts = series.map(({ label, events }) => createTimelineTrack(
      `${label} UP 时间轴`, groupUpEventsByVersion(events, core.compareVersionGroup), maxCost,
    ));
    parts.push(createAverageUpCurve(series));

    core.timelineSection.innerHTML = '<div class="section-header"><h2>时间轴</h2></div>';
    const shell = document.createElement('div');
    shell.className = 'card timeline-shell';
    shell.append(...parts.map(({ node }) => node));
    core.timelineSection.appendChild(shell);
    show();
  }

  return { clear, hide, show, renderTimeline };
};
