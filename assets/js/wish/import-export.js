'use strict';

GenshinLog.wish.importExport = (view) => {
  const { state } = view;

  function renderEmptyState() {
    view.core.overviewSection.innerHTML = `
    <div class="card landing-card">
      <div class="landing-badge">抽卡记录</div>
      <h2>现在就可以开始</h2>
      <p>你可以上传已有的抽卡记录或 UIGF 文件、下载模板开始整理，或者先加载示例数据看看页面结构。</p>
      <div class="tools-actions landing-actions">
        <button id="wish-empty-download-template" class="ghost-button compact-button" type="button">下载模板</button>
        <button id="wish-empty-load-sample" class="ghost-button compact-button" type="button">加载示例数据</button>
        <button id="empty-import-uigf" class="ghost-button compact-button" type="button">导入 UIGF</button>
        <button id="empty-upload-data" class="primary-button compact-button" type="button">上传抽卡记录</button>
      </div>
    </div>
  `;
    view.core.overviewSection.querySelector('#wish-empty-download-template')?.addEventListener('click', () => view.core.templateBtn?.click());
    view.core.overviewSection.querySelector('#wish-empty-load-sample')?.addEventListener('click', () => view.core.sampleBtn?.click());
    view.core.overviewSection.querySelector('#empty-import-uigf')?.addEventListener('click', () => view.core.uigfBtn?.click());
    view.core.overviewSection.querySelector('#empty-upload-data')?.addEventListener('click', () => view.core.uploadBtn?.click());
    view.core.bannerSection.innerHTML = '';
    view.core.timelineSection.innerHTML = '';
    view.core.characterOverviewSection.innerHTML = '';
    view.core.historySection.innerHTML = '';
  }

  function buildTemplateData() {
    return {
      dataType: view.core.WISH_DATA_TYPE,
      schemaVersion: 4,
      wishData: {
        standard: {
          totalPulls: 0,
          fiveStarHistory: [],
          fourStarPullIndices: {
            character: [],
            weapon: [],
          },
        },
        limitedCharacter: {
          totalPulls: 0,
          fiveStarHistory: [],
          fourStarPullIndices: {
            character: [],
            weapon: [],
          },
        },
        limitedWeapon: {
          totalPulls: 0,
          fiveStarHistory: [],
          fourStarPullIndices: {
            character: [],
            weapon: [],
          },
        },
      },
    };
  }

  async function importFromFile(file) {
    const text = await file.text();
    const payload = JSON.parse(text);
    const normalized = view.core.validateAndNormalizeData(payload);
    state.currentData = normalized;
    state.baselineData = view.core.cloneData(normalized);
    state.currentFileName = file.name;
    state.currentPages = Object.fromEntries(view.core.BANNERS.map((banner) => [banner.key, 1]));
    view.core.setDirty(false);
    view.core.persistBaselineData();
    view.core.persistSnapshot();
    view.core.updateCurrentFileLabel();
    view.core.rerender();
  }

  function getBannerRows(uigfList, gachaType, offset = 0) {
    const normalizedType = String(gachaType);
    const rows = uigfList.filter((row) => String(row.gacha_type) === normalizedType);
    const total = rows.length;
    return rows.map((row, index) => ({
      ...row,
      originalLocalIndex: index + 1,
      reversedLocalIndex: total - index,
      pullIndex: total - index + offset,
    }));
  }

  function ensureSortedUnique(values) {
    return [...new Set(values)].sort((a, b) => a - b);
  }

  function buildTimedOffsetCheck(schema, uigfList, gachaType) {
    const bannerKey = view.core.BANNER_KEY_BY_GACHA_TYPE[gachaType];
    const schemaTimed = schema.wishData[bannerKey].fiveStarHistory.filter((row) => row.time);
    const uigfTimedFive = getBannerRows(uigfList, gachaType).filter((row) => String(row.rank_type) === '5');

    const byTime = new Map();
    for (const row of uigfTimedFive) {
      if (!byTime.has(row.time)) byTime.set(row.time, []);
      byTime.get(row.time).push(row);
    }

    const offsetVotes = new Map();

    for (const row of schemaTimed) {
      const candidates = (byTime.get(row.time) || []).filter(
        (item) => item.name === row.itemName && item.item_type === row.itemType,
      );

      for (const candidate of candidates) {
        const offset = row.pullIndex - candidate.reversedLocalIndex;
        if (!Number.isInteger(offset) || offset < 0) continue;
        offsetVotes.set(offset, (offsetVotes.get(offset) ?? 0) + 1);
      }
    }

    const rankedOffsets = [...offsetVotes.entries()]
      .map(([offset, support]) => ({ offset, support }))
      .sort((a, b) => b.support - a.support || a.offset - b.offset);
    const best = rankedOffsets[0] ?? null;
    const hasUniqueWinner = Boolean(best) && (rankedOffsets[1]?.support ?? 0) < best.support;
    const inferredOffset = hasUniqueWinner ? best.offset : null;
    return {
      gachaType: String(gachaType),
      bannerKey,
      rankedOffsets,
      inferredOffset,
      support: hasUniqueWinner ? best.support : 0,
      ok: hasUniqueWinner,
    };
  }

  function bannerHasData(banner) {
    return Number(banner?.totalPulls ?? 0) > 0
      || (banner?.fiveStarHistory?.length ?? 0) > 0
      || (banner?.fourStarPullIndices?.character?.length ?? 0) > 0
      || (banner?.fourStarPullIndices?.weapon?.length ?? 0) > 0;
  }

  function resolveUigfOffset(schema, uigfList, gachaType) {
    const bannerKey = view.core.BANNER_KEY_BY_GACHA_TYPE[gachaType];
    const importedCount = uigfList.filter((row) => String(row.gacha_type) === String(gachaType)).length;

    if (importedCount === 0) {
      return {
        gachaType: String(gachaType),
        bannerKey,
        rankedOffsets: [],
        inferredOffset: 0,
        appliedOffset: 0,
        ok: true,
        skipped: true,
        statusText: 'UIGF 中无该池记录',
        support: 0,
      };
    }

    if (!bannerHasData(schema.wishData[bannerKey])) {
      return {
        gachaType: String(gachaType),
        bannerKey,
        rankedOffsets: [],
        inferredOffset: 0,
        appliedOffset: 0,
        ok: true,
        skipped: true,
        statusText: '空池初始化，从第 1 抽开始',
        support: 0,
      };
    }

    const check = buildTimedOffsetCheck(schema, uigfList, gachaType);
    return {
      ...check,
      appliedOffset: check.ok ? check.inferredOffset : null,
      statusText: check.ok ? `已由 ${check.support} 条位置关系确认` : '无法确定唯一 offset',
    };
  }

  function getPullVersionByTime(time) {
    const matched = GENSHIN_VERSION_INFO.getVersionPhaseByDate(time);
    if (!matched) return null;
    return {
      label: matched.version.label,
      group: matched.phase.group,
    };
  }

  function buildDiff(schema, uigfList, gachaType, offset = 0) {
    const bannerKey = view.core.BANNER_KEY_BY_GACHA_TYPE[gachaType];
    const banner = schema.wishData[bannerKey];
    const mapped = getBannerRows(uigfList, gachaType, offset);

    const existingFourCharacter = new Set(banner.fourStarPullIndices.character);
    const existingFourWeapon = new Set(banner.fourStarPullIndices.weapon);
    const existingFive = new Map(banner.fiveStarHistory.map((row) => [row.pullIndex, row]));

    const newFourStars = [];
    const patchFiveStars = [];
    const newFiveStars = [];
    const conflicts = [];

    for (const row of mapped) {
      const pullIndex = row.pullIndex;

      if (String(row.rank_type) === '4') {
        const targetType = row.item_type === '角色' ? 'character' : row.item_type === '武器' ? 'weapon' : null;
        const existingType = existingFourCharacter.has(pullIndex)
          ? 'character'
          : existingFourWeapon.has(pullIndex)
            ? 'weapon'
            : null;

        if (!existingType) {
          newFourStars.push({
            pullIndex,
            itemType: row.item_type,
            name: row.name,
            time: row.time,
            originalLocalIndex: row.originalLocalIndex,
            reversedLocalIndex: row.reversedLocalIndex,
          });
        } else if (existingType !== targetType) {
          const existingRecord = {
            pullIndex,
            existingType,
            newType: targetType,
            name: row.name,
            time: row.time,
          };
          if (
            (existingType === 'character' && targetType === 'weapon' && row.name === '昭心') ||
            (existingType === 'weapon' && targetType === 'character' && row.name === '砂糖')
          ) {
            // confirmed historical correction
          } else {
            conflicts.push(existingRecord);
          }
        }
      }

      if (String(row.rank_type) === '5') {
        const existing = existingFive.get(pullIndex);
        if (!existing) {
          newFiveStars.push({
            pullIndex,
            itemName: row.name,
            itemType: row.item_type,
            time: row.time,
            resultType: view.core.inferLimitedResultType(bannerKey, row.name, row.item_type),
            capturingRadiance: null,
            pullVersion: view.core.isLimitedBanner(bannerKey) ? getPullVersionByTime(row.time) : null,
            originalLocalIndex: row.originalLocalIndex,
            reversedLocalIndex: row.reversedLocalIndex,
          });
        } else {
          const changes = {};
          if (existing.time !== row.time) changes.time = { from: existing.time, to: row.time };
          if (existing.itemName !== row.name) changes.itemName = { from: existing.itemName, to: row.name };
          if (existing.itemType !== row.item_type) changes.itemType = { from: existing.itemType, to: row.item_type };
          if (Object.keys(changes).length > 0) {
            patchFiveStars.push({ pullIndex, changes });
          }
        }
      }
    }

    return {
      bannerKey,
      bannerLabel: view.core.BANNERS.find((item) => item.key === bannerKey)?.label ?? bannerKey,
      gachaType: String(gachaType),
      offset,
      currentTotalPulls: banner.totalPulls,
      candidateTotalPulls: Math.max(banner.totalPulls, ...mapped.map((row) => row.pullIndex), banner.totalPulls),
      newFourStars,
      newFiveStars,
      patchFiveStars,
      conflicts,
    };
  }

  function applyDiff(schema, diff) {
    const banner = schema.wishData[diff.bannerKey];
    const four = banner.fourStarPullIndices;

    const removeIndex = (pullIndex) => {
      four.character = four.character.filter((x) => x !== pullIndex);
      four.weapon = four.weapon.filter((x) => x !== pullIndex);
    };

    const addIndex = (pullIndex, type) => {
      removeIndex(pullIndex);
      four[type].push(pullIndex);
      four.character = ensureSortedUnique(four.character);
      four.weapon = ensureSortedUnique(four.weapon);
    };

    banner.totalPulls = diff.candidateTotalPulls;

    for (const patch of diff.patchFiveStars) {
      const rec = banner.fiveStarHistory.find((item) => item.pullIndex === patch.pullIndex);
      if (!rec) continue;
      if (patch.changes.time) rec.time = patch.changes.time.to;
      if (patch.changes.itemName) rec.itemName = patch.changes.itemName.to;
      if (patch.changes.itemType) rec.itemType = patch.changes.itemType.to;
      rec.source = rec.source ?? 'auto';
    }

    for (const item of diff.newFourStars) {
      const type = item.itemType === '角色' ? 'character' : 'weapon';
      addIndex(item.pullIndex, type);
    }

    for (const item of diff.conflicts) {
      addIndex(item.pullIndex, item.newType);
    }

    for (const item of diff.newFiveStars) {
      banner.fiveStarHistory.push({
        id: `${diff.bannerKey}-${item.pullIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        pullIndex: item.pullIndex,
        time: item.time,
        itemName: item.itemName,
        itemType: item.itemType,
        resultType: item.resultType ?? (diff.bannerKey === 'standard' ? 'off-banner' : 'unknown'),
        capturingRadiance: item.capturingRadiance ?? null,
        pullVersion: item.pullVersion
          ? {
              label: item.pullVersion.label ?? '',
              group: item.pullVersion.group ?? null,
            }
          : null,
        source: 'auto',
      });
    }

    banner.fiveStarHistory.sort((a, b) => a.pullIndex - b.pullIndex);
  }

  function summarizeUigfResult(checks, diffs) {
    const count = diffs.reduce((acc, diff) => ({
      newFourStars: acc.newFourStars + diff.newFourStars.length,
      newFiveStars: acc.newFiveStars + diff.newFiveStars.length,
      patchFiveStars: acc.patchFiveStars + diff.patchFiveStars.length,
      conflicts: acc.conflicts + diff.conflicts.length,
      totalPullsRaised: acc.totalPullsRaised + (diff.candidateTotalPulls > diff.currentTotalPulls ? 1 : 0),
    }), { newFourStars: 0, newFiveStars: 0, patchFiveStars: 0, conflicts: 0, totalPullsRaised: 0 });

    const failed = checks.filter((item) => !item.ok);
    return { count, failed };
  }

  function getUigfSupplementalItems(review) {
    if (!review?.diffs) return [];
    return review.diffs.flatMap((diff) => {
      if (!view.core.isLimitedBanner(diff.bannerKey)) return [];
      return diff.newFiveStars.map((item, itemIndex) => ({
        diff,
        item,
        itemIndex,
        key: `${diff.bannerKey}:${item.pullIndex}:${itemIndex}`,
      }));
    });
  }

  function renderResultTypeOptions(value) {
    return [
      ['up', 'up'],
      ['off-banner', 'off-banner'],
      ['unknown', 'unknown'],
    ].map(([optionValue, label]) => `<option value="${optionValue}"${value === optionValue ? ' selected' : ''}>${label}</option>`).join('');
  }

  function renderCapturingRadianceOptions(value) {
    return [
      ['', '未记录'],
      ['true', '是'],
      ['false', '否'],
    ].map(([optionValue, label]) => {
      const normalizedValue = value === null || value === undefined ? '' : String(Boolean(value));
      return `<option value="${optionValue}"${normalizedValue === optionValue ? ' selected' : ''}>${label}</option>`;
    }).join('');
  }

  function renderVersionPhaseOptions(selectedGroup = '') {
    const options = GENSHIN_VERSION_INFO.versions.flatMap((version) => (
      [version.firstHalf, version.secondHalf].map((phase) => ({
        value: phase.group,
        label: `${version.label}·${phase.label}`,
      }))
    ));
    return [
      `<option value=""${selectedGroup ? '' : ' selected'}>请选择版本阶段</option>`,
      ...options.map((option) => `<option value="${option.value}"${selectedGroup === option.value ? ' selected' : ''}>${option.label}</option>`),
    ].join('');
  }

  function renderUigfSupplementalSection(review) {
    const items = getUigfSupplementalItems(review);
    if (!items.length) {
      return `
      <section class="uigf-section">
        <h4>待补充信息</h4>
        <div class="uigf-note">本次没有新增限定 5★ 记录。</div>
      </section>
    `;
    }

    const rows = items.map(({ diff, item, itemIndex }) => {
      const versionGroup = item.pullVersion?.group ?? '';
      const captureControl = diff.bannerKey === 'limitedCharacter'
        ? `<select data-uigf-field="capturingRadiance" data-banner="${diff.bannerKey}" data-index="${itemIndex}">${renderCapturingRadianceOptions(item.capturingRadiance)}</select>`
        : '<span class="uigf-muted-cell">—</span>';

      return `
      <tr>
        <td>${view.core.escapeHtml(diff.bannerLabel)}</td>
        <td>${item.pullIndex}</td>
        <td>${view.core.escapeHtml(item.itemName)}</td>
        <td>${view.core.escapeHtml(item.itemType)}</td>
        <td>
          <select data-uigf-field="resultType" data-banner="${diff.bannerKey}" data-index="${itemIndex}">
            ${renderResultTypeOptions(item.resultType ?? 'unknown')}
          </select>
        </td>
        <td>
          <select data-uigf-field="pullVersionGroup" data-banner="${diff.bannerKey}" data-index="${itemIndex}">
            ${renderVersionPhaseOptions(versionGroup)}
          </select>
        </td>
        <td>${captureControl}</td>
      </tr>
    `;
    }).join('');

    return `
    <section class="uigf-section">
      <h4>待补充信息</h4>
      <div class="uigf-supplemental-toolbar">
        <label>
          <span>批量版本阶段</span>
          <select id="uigf-batch-version-group">${renderVersionPhaseOptions()}</select>
        </label>
        <button type="button" class="ghost-button compact-button" id="uigf-batch-fill-empty">填充空白</button>
        <button type="button" class="ghost-button compact-button" id="uigf-batch-fill-all">覆盖全部</button>
      </div>
      <div class="table-wrap uigf-supplemental-table-wrap">
        <table class="uigf-supplemental-table">
          <thead>
            <tr>
              <th>池子</th>
              <th>抽位</th>
              <th>名称</th>
              <th>类型</th>
              <th>结果</th>
              <th>版本阶段</th>
              <th>捕获明光</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
  }

  function bindUigfSupplementalControls() {
    const fillVersionInputs = (overwrite) => {
      const groupValue = view.core.uigfReviewContent.querySelector('#uigf-batch-version-group')?.value.trim() ?? '';

      view.core.uigfReviewContent.querySelectorAll('[data-uigf-field="pullVersionGroup"]').forEach((select) => {
        if (overwrite || !select.value.trim()) select.value = groupValue;
      });
    };

    view.core.uigfReviewContent.querySelector('#uigf-batch-fill-empty')?.addEventListener('click', () => fillVersionInputs(false));
    view.core.uigfReviewContent.querySelector('#uigf-batch-fill-all')?.addEventListener('click', () => fillVersionInputs(true));
  }

  function syncUigfSupplementalInputs(review) {
    const items = getUigfSupplementalItems(review);
    for (const { diff, item, itemIndex } of items) {
      const fieldSelector = (field) => `[data-uigf-field="${field}"][data-banner="${diff.bannerKey}"][data-index="${itemIndex}"]`;
      const resultType = view.core.uigfReviewContent.querySelector(fieldSelector('resultType'))?.value ?? 'unknown';
      const group = view.core.uigfReviewContent.querySelector(fieldSelector('pullVersionGroup'))?.value.trim() ?? '';
      const captureValue = view.core.uigfReviewContent.querySelector(fieldSelector('capturingRadiance'))?.value ?? '';
      const versionPhase = GENSHIN_VERSION_INFO.getVersionPhaseByGroup(group);

      if (!versionPhase) {
        throw new Error(`请选择 ${diff.bannerLabel} ${item.pullIndex} 抽 ${item.itemName} 的版本阶段。`);
      }

      item.resultType = resultType;
      item.pullVersion = { label: versionPhase.version.label, group: versionPhase.phase.group };
      item.capturingRadiance = diff.bannerKey === 'limitedCharacter'
        ? (captureValue === '' ? null : captureValue === 'true')
        : null;
    }
  }

  function renderUigfReviewPanel(review) {
    const { count, failed } = summarizeUigfResult(review.checks, review.diffs);

    const checkHtml = review.checks.map((check) => {
      const status = check.ok ? check.statusText ?? '通过' : check.statusText ?? '失败';
      const offset = check.appliedOffset === null || check.appliedOffset === undefined
        ? '不可用'
        : String(check.appliedOffset);
      return `
      <div class="uigf-check-card ${check.ok ? 'is-ok' : 'is-failed'}">
        <div><strong>${view.core.BANNERS.find((item) => item.key === check.bannerKey)?.label ?? check.bannerKey}</strong></div>
        <div>校验：${status}</div>
        <div>采用 offset：${offset}</div>
      </div>
    `;
    }).join('');

    const diffHtml = review.diffs.map((diff) => {
      const totalPullsNote = diff.candidateTotalPulls > diff.currentTotalPulls
        ? `<div class="uigf-note">总抽数将从 ${diff.currentTotalPulls} 提升到 ${diff.candidateTotalPulls}</div>`
        : '';

      const newFiveHtml = diff.newFiveStars.length
        ? `<details class="uigf-details"><summary>新增 5★（${diff.newFiveStars.length}）</summary><ul>${diff.newFiveStars.map((item) => `<li>${item.pullIndex} 抽：${item.itemName}（${item.itemType}）${item.time ? `｜${item.time}` : ''}</li>`).join('')}</ul></details>`
        : '';

      const patchFiveHtml = diff.patchFiveStars.length
        ? `<details class="uigf-details"><summary>修补已有 5★（${diff.patchFiveStars.length}）</summary><ul>${diff.patchFiveStars.map((item) => {
            const parts = [];
            if (item.changes.time) parts.push(`时间 ${item.changes.time.from ?? '—'} → ${item.changes.time.to ?? '—'}`);
            if (item.changes.itemName) parts.push(`名称 ${item.changes.itemName.from} → ${item.changes.itemName.to}`);
            if (item.changes.itemType) parts.push(`类型 ${item.changes.itemType.from} → ${item.changes.itemType.to}`);
            return `<li>${item.pullIndex} 抽：${parts.join('；')}</li>`;
          }).join('')}</ul></details>`
        : '';

      const newFourHtml = diff.newFourStars.length
        ? `<details class="uigf-details"><summary>新增 4★ 索引（${diff.newFourStars.length}）</summary><ul>${diff.newFourStars.slice(0, 20).map((item) => `<li>${item.pullIndex} 抽：${item.name}（${item.itemType}）</li>`).join('')}</ul>${diff.newFourStars.length > 20 ? '<div class="uigf-note">仅展示前 20 条</div>' : ''}</details>`
        : '';

      const conflictsHtml = diff.conflicts.length
        ? `<details class="uigf-details"><summary>4★ 冲突（${diff.conflicts.length}）</summary><ul>${diff.conflicts.map((item) => `<li>${item.pullIndex} 抽：现有 ${item.existingType}，UIGF 判定 ${item.newType}，名称 ${item.name}</li>`).join('')}</ul><div class="uigf-note">当前实现会优先采用 UIGF 判定类型。</div></details>`
        : '';

      return `
      <article class="card uigf-diff-card">
        <h4>${diff.bannerLabel}</h4>
        <div class="uigf-summary-line">新增 4★：${diff.newFourStars.length} ｜ 新增 5★：${diff.newFiveStars.length} ｜ 修补 5★：${diff.patchFiveStars.length} ｜ 冲突：${diff.conflicts.length}</div>
        ${totalPullsNote}
        ${newFiveHtml}
        ${patchFiveHtml}
        ${newFourHtml}
        ${conflictsHtml}
      </article>
    `;
    }).join('');

    view.core.uigfReviewContent.innerHTML = `
    <div class="uigf-overview-grid">
      <div class="uigf-overview-item"><span>新增 4★</span><strong>${count.newFourStars}</strong></div>
      <div class="uigf-overview-item"><span>新增 5★</span><strong>${count.newFiveStars}</strong></div>
      <div class="uigf-overview-item"><span>修补 5★</span><strong>${count.patchFiveStars}</strong></div>
      <div class="uigf-overview-item"><span>发现冲突</span><strong>${count.conflicts}</strong></div>
    </div>
    <section class="uigf-section">
      <h4>偏移校验</h4>
      <div class="uigf-check-grid">${checkHtml}</div>
      ${failed.length ? '<div class="uigf-warning">存在 offset 校验失败，当前不建议应用导入结果。</div>' : ''}
    </section>
    <section class="uigf-section">
      <h4>变更详情</h4>
      <div class="uigf-diff-grid">${diffHtml}</div>
    </section>
    ${renderUigfSupplementalSection(review)}
  `;

    bindUigfSupplementalControls();
    view.core.uigfReviewApplyBtn.disabled = failed.length > 0;
  }

  async function analyzeUigfFromFile(file) {
    const text = await file.text();
    const imported = JSON.parse(text);
    const uigfList = Array.isArray(imported.list) ? imported.list : [];
    if (!uigfList.length) {
      throw new Error('UIGF 文件缺少 list 数组，或数组为空。');
    }

    const isInitialization = !state.currentData;
    const baseData = state.currentData ?? buildTemplateData();
    const checks = ['200', '301', '302'].map((gachaType) => resolveUigfOffset(baseData, uigfList, gachaType));
    const diffs = checks.map((check) => buildDiff(baseData, uigfList, check.gachaType, check.appliedOffset ?? 0));
    return {
      fileName: file.name,
      isInitialization,
      initialData: isInitialization ? baseData : null,
      checks,
      diffs,
    };
  }

  return {
    analyzeUigfFromFile,
    applyDiff,
    buildDiff,
    buildTemplateData,
    getPullVersionByTime,
    importFromFile,
    renderEmptyState,
    renderUigfReviewPanel,
    renderVersionPhaseOptions,
    resolveUigfOffset,
    summarizeUigfResult,
    syncUigfSupplementalInputs,
  };
};
