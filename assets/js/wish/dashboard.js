'use strict';

GenshinLog.wish.dashboard = (view) => {
  const { root } = view;

  function renderOverview(data) {
    const standardPulls = data.wishData.standard.totalPulls;
    const limitedPulls = data.wishData.limitedCharacter.totalPulls + data.wishData.limitedWeapon.totalPulls;
    const limitedHistory = [
      ...data.wishData.limitedCharacter.fiveStarHistory,
      ...data.wishData.limitedWeapon.fiveStarHistory,
    ];
    const totalFiveStars = data.wishData.standard.fiveStarHistory.length + limitedHistory.length;
    const limitedFiveStars = limitedHistory.filter((item) => item.resultType === 'up').length;

    const cards = document.createElement('div');
    cards.className = 'grid cards-4';
    cards.append(
      view.core.makeStatCard('常驻总抽数', view.core.fmt(standardPulls), ''),
      view.core.makeStatCard('限定总抽数', view.core.fmt(limitedPulls), ''),
      view.core.makeStatCard('总 5★', view.core.fmt(totalFiveStars), ''),
      view.core.makeStatCard('UP 5★', view.core.fmt(limitedFiveStars), ''),
    );

    view.core.overviewSection.innerHTML = '';
    view.core.overviewSection.appendChild(cards);
  }

  function renderBannerCards(data) {
    view.core.bannerSection.innerHTML = `
      <div class="section-header">
        <h2>池子概览</h2>
      </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'grid cards-3';

    view.core.BANNERS.forEach((banner) => {
      const tpl = root.querySelector('#banner-card-template');
      const node = tpl.content.firstElementChild.cloneNode(true);
      const bannerData = data.wishData[banner.key];
      const history = bannerData.fiveStarHistory || [];
      const allIntervals = view.core.getIntervals(history);
      const upIntervals = view.core.getUpIntervals(history);
      const avgGap = view.core.average(allIntervals);
      const avgUpGap = view.core.average(upIntervals);
      const upRate = banner.key === 'standard' ? null : view.core.getResultRate(history, 'up');
      const fiveStarRate = view.core.getFiveStarRate(bannerData.totalPulls, history.length);
      const latestNames = [...history]
        .sort((a, b) => b.pullIndex - a.pullIndex)
        .slice(0, 6)
        .map((item) => item.itemName)
        .join(' / ');
      const lastFiveStar = history.length ? history[history.length - 1].itemName : '暂无';

      node.querySelector('.banner-title').textContent = banner.label;
      node.querySelector('.banner-subtitle').textContent = banner.subtitle;
      node.querySelector('.banner-pill').textContent = banner.key === 'standard'
        ? `${view.core.fmt(history.length)} 次 5★`
        : `${view.core.fmt(history.length)} 次 5★｜${view.core.fmt(history.filter((item) => item.resultType === 'up').length)} UP`;

      const gridEl = node.querySelector('.banner-grid');
      const metaBoxes = [
        view.core.createMetaBox('总抽数', view.core.fmt(bannerData.totalPulls)),
        view.core.createMetaBox('当前垫抽', view.core.fmt(bannerData.totalPulls - (history.length ? history[history.length - 1].pullIndex : 0))),
        view.core.createMetaBox('5★ 出率', view.core.pct(fiveStarRate)),
        view.core.createMetaBox(
          banner.key === 'standard' ? '5★ 平均间隔' : 'UP 5★ 平均间隔',
          `${(banner.key === 'standard' ? avgGap : avgUpGap).toFixed(2)} 抽`,
        ),
        view.core.createMetaBox(
          '4★ 角色 | 武器',
          `${view.core.fmt((bannerData.fourStarPullIndices?.character || []).length)}｜${view.core.fmt((bannerData.fourStarPullIndices?.weapon || []).length)}`,
        ),
      ];
      if (banner.key !== 'standard') {
        metaBoxes.push(view.core.createMetaBox('UP 率', view.core.pct(upRate)));
      }
      gridEl.append(...metaBoxes);

      const totalPullsBox = gridEl.querySelector('.meta-box:first-child');
      if (totalPullsBox) {
        totalPullsBox.classList.add('meta-box-editable');
        const editTotalPullsBtn = document.createElement('button');
        editTotalPullsBtn.type = 'button';
        editTotalPullsBtn.className = 'ghost-button meta-box-corner-button';
        editTotalPullsBtn.textContent = 'i';
        editTotalPullsBtn.setAttribute('aria-label', `修改${banner.label}总抽数`);
        editTotalPullsBtn.title = '修改总抽数';
        editTotalPullsBtn.addEventListener('click', () => view.editor.openTotalPullsDialog(banner.key));
        totalPullsBox.appendChild(editTotalPullsBtn);
      }

      const notes = [`最后 5★：${lastFiveStar}`];
      if (latestNames) notes.push(`最近 6 次：${latestNames}`);
      node.querySelector('.banner-note').textContent = notes.join(' ｜ ');

      grid.appendChild(node);
    });

    view.core.bannerSection.appendChild(grid);
  }

  return {
    renderBannerCards,
    renderOverview,
  };
};
