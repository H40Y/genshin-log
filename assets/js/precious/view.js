'use strict';

GenshinLog.precious.rendering = (view) => {
  const { state } = view;

  function buildPreciousRecordId(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
  function groupVersionsForDisplay() {
    const grouped = new Map();
    view.core.sortVersions(GENSHIN_VERSION_INFO.versions).forEach((version) => {
      const key = version.group || view.core.inferVersionGroup(version.sortKey, version.label);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(version);
    });
    return [...grouped.entries()].sort((a, b) => Number(String(a[0]).match(/^\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER) - Number(String(b[0]).match(/^\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER));
  }
  function getVersionGroups() { return groupVersionsForDisplay(); }
  function getLatestExpenseVersionId(materialKey) {
    const expenses = view.core.getPreciousMaterialData(materialKey).expenses || [];
    if (expenses.length) {
      const latestExpense = expenses
        .slice()
        .sort((a, b) => view.core.compareVersionGroup(view.core.getVersionMap().get(a.versionId)?.sortKey, view.core.getVersionMap().get(b.versionId)?.sortKey))[expenses.length - 1];
      if (latestExpense?.versionId) return latestExpense.versionId;
    }
    return GENSHIN_VERSION_INFO.getCurrentVersion()?.id ?? GENSHIN_VERSION_INFO.versions[0]?.id ?? '';
  }
  function groupExpensesByVersion(expenses) {
    const grouped = new Map();
    expenses.forEach((item) => { const key = item.versionId || 'unassigned'; if (!grouped.has(key)) grouped.set(key, []); grouped.get(key).push(item); });
    return [...grouped.entries()].sort((a, b) => view.core.compareVersionGroup(view.core.getVersionMap().get(a[0])?.sortKey, view.core.getVersionMap().get(b[0])?.sortKey));
  }
  function paginateExpenseGroups(groups, pageSize = view.core.PRECIOUS_EXPENSE_PAGE_SIZE) {
    if (!groups.length) return [];
    const pages = [];
    let currentPage = [];
    let currentCount = 0;
    groups.forEach((group) => {
      const groupCount = group[1].length;
      if (!currentPage.length) {
        currentPage.push(group);
        currentCount = groupCount;
        return;
      }
      if (currentCount + groupCount <= pageSize) {
        currentPage.push(group);
        currentCount += groupCount;
        return;
      }
      pages.push(currentPage);
      currentPage = [group];
      currentCount = groupCount;
    });
    if (currentPage.length) pages.push(currentPage);
    return pages;
  }
  function getExpensePage(materialKey, totalPages) {
    const currentPage = state.preciousExpensePageByMaterial[materialKey] ?? totalPages;
    return Math.min(Math.max(currentPage, 1), Math.max(totalPages, 1));
  }
  function setExpensePage(materialKey, page) {
    state.preciousExpensePageByMaterial[materialKey] = page;
    rerenderPrecious();
  }

  function createIconButton(title, onClick) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'icon-button'; button.textContent = '+'; button.title = title; button.setAttribute('aria-label', title); button.addEventListener('click', onClick); return button;
  }
  function createBlockHeader(title, summary, addTitle, onAdd) {
    const header = document.createElement('div'); header.className = 'block-header';
    const left = document.createElement('div'); left.className = 'block-header-left';
    const h3 = document.createElement('h3'); h3.textContent = title; left.appendChild(h3);
    if (summary) { const badge = document.createElement('div'); badge.className = 'history-summary'; badge.textContent = summary; left.appendChild(badge); }
    const right = document.createElement('div'); if (onAdd) right.appendChild(createIconButton(addTitle, onAdd));
    header.append(left, right); return header;
  }
  function createSanctifyingEssenceProgress() {
    const progress = view.core.getSanctifyingEssenceProgress();
    const list = document.createElement('div');
    list.className = 'essence-progress-list';
    list.setAttribute('aria-label', `启圣之尘重塑进度：${view.core.fmt(progress.current)} / ${view.core.SANCTIFYING_ESSENCE_PROGRESS_CYCLE}`);
    progress.stages.forEach((value, index) => {
      const percent = (value / view.core.SANCTIFYING_ESSENCE_PROGRESS_STEP) * 100;
      const milestoneLabel = index === 2 ? '谕告重塑' : '高阶重塑';
      const item = document.createElement('span');
      item.className = 'essence-progress-item';
      const ring = document.createElement('div');
      ring.className = `essence-progress-ring${index === 2 ? ' is-oracle' : ''}${value === 0 ? ' is-empty' : ''}`;
      const tooltipId = `essence-progress-tooltip-${index + 1}`;
      ring.tabIndex = 0;
      ring.setAttribute('role', 'img');
      ring.setAttribute('aria-label', milestoneLabel);
      ring.setAttribute('aria-describedby', tooltipId);
      ring.innerHTML = `<svg viewBox="0 0 28 28" aria-hidden="true"><circle class="essence-progress-track" cx="14" cy="14" r="10" pathLength="100"></circle><circle class="essence-progress-value" cx="14" cy="14" r="10" pathLength="100" stroke-dasharray="${percent} 100"></circle></svg>`;
      const tooltip = document.createElement('span');
      tooltip.className = 'essence-progress-tooltip';
      tooltip.id = tooltipId;
      tooltip.setAttribute('role', 'tooltip');
      tooltip.textContent = `${milestoneLabel}：${view.core.fmt(value)} / ${view.core.SANCTIFYING_ESSENCE_PROGRESS_STEP}`;
      item.append(ring, tooltip); list.appendChild(item);
    });
    return list;
  }
  function createMaterialTabs(materialKey, activePanel, counts) {
    const tabs = document.createElement('div');
    tabs.className = 'precious-material-tabs';
    tabs.setAttribute('role', 'tablist');
    [
      ['income', '收入', counts.income],
      ['expense', '支出', counts.expense],
    ].forEach(([panel, label, count]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = activePanel === panel ? 'precious-material-tab is-active' : 'precious-material-tab';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', activePanel === panel ? 'true' : 'false');
      button.textContent = `${label} ${view.core.fmt(count)}`;
      button.addEventListener('click', () => {
        state.preciousMobilePanelByMaterial[materialKey] = panel;
        rerenderPrecious();
      });
      tabs.appendChild(button);
    });
    return tabs;
  }
  function buildPreciousStatCard(materialKey) {
    const node = document.createElement('article'); node.className = 'card precious-stat-card';
    const summary = view.core.summarizeMaterial(materialKey);
    node.innerHTML = `<div class="precious-stat-title">${view.core.getMaterialLabel(materialKey)}</div>`;
    const grid = document.createElement('div'); grid.className = 'precious-stat-grid';
    grid.append(view.core.createMetaBox('总收入', view.core.fmt(summary.incomeTotal)), view.core.createMetaBox('总支出', view.core.fmt(summary.expenseTotal)), view.core.createMetaBox('当前结余', view.core.fmt(summary.balance)));
    node.appendChild(grid); return node;
  }
  function buildPreciousIncomeSubBlock(materialKey) {
    const material = view.core.getPreciousMaterialData(materialKey);
    const groups = [
      ...material.versionIncomeRecords.map((record) => ({
        id: record.id,
        type: 'version',
        title: view.core.getVersionIncomeSourceLabel(materialKey, record.sourceKey),
        items: [{
          id: record.id,
          type: 'version',
          sourceLabel: view.core.getVersionIncomeSourceLabel(materialKey, record.sourceKey),
          cycleLabel: view.core.getIncomeCycleLabel(materialKey, record.sourceKey, record),
          amount: record.entries.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0),
          note: record.note ?? '',
        }],
      })),
      ...material.otherIncomes.reduce((acc, record) => {
        const existing = acc.find((group) => group.title === record.source);
        const item = {
          id: record.id,
          type: 'other',
          sourceLabel: record.source,
          cycleLabel: view.core.getIncomeCycleLabel(materialKey, record.source, record),
          amount: record.amount,
          note: record.note ?? '',
        };
        if (existing) existing.items.push(item);
        else acc.push({ id: `group-${record.source}`, type: 'other-group', title: record.source, items: [item] });
        return acc;
      }, []),
    ].sort((a, b) => view.core.getIncomeSourceSortIndex(a.type === 'version' ? material.versionIncomeRecords.find((record) => record.id === a.id)?.sourceKey : a.title) - view.core.getIncomeSourceSortIndex(b.type === 'version' ? material.versionIncomeRecords.find((record) => record.id === b.id)?.sourceKey : b.title) || a.title.localeCompare(b.title, 'zh-CN'));
    const totalAmount = groups.reduce((sum, group) => sum + group.items.reduce((inner, item) => inner + (Number(item.amount) || 0), 0), 0);
    const card = document.createElement('section'); card.className = 'subcard';
    card.appendChild(createBlockHeader('收入', `${view.core.fmt(totalAmount)} 个`, `新增${view.core.getMaterialLabel(materialKey)}收入`, () => view.editor.openCreatePreciousIncomeDialog(materialKey)));
    if (!groups.length) { const note = document.createElement('div'); note.className = 'empty-state'; note.textContent = '暂无收入记录'; card.appendChild(note); return card; }
    groups.forEach((group) => {
      const section = document.createElement('div'); section.className = 'nested-group';
      const groupAmount = group.items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const title = document.createElement('div'); title.className = 'nested-group-title'; title.textContent = `${group.title} · ${view.core.fmt(groupAmount)} 个`; section.appendChild(title);
      const tableWrap = document.createElement('div'); tableWrap.className = 'table-wrap';
      const table = document.createElement('table'); table.className = 'income-table'; table.innerHTML = '<colgroup><col class="income-col-cycle"><col class="income-col-amount"><col class="income-col-note"><col class="income-col-action"></colgroup><thead><tr><th>周期</th><th>数量</th><th>备注</th><th>操作</th></tr></thead>';
      const tbody = document.createElement('tbody');
      group.items.forEach((item) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${item.cycleLabel}</td><td>${view.core.fmt(item.amount)}</td><td>${item.note || '—'}</td><td><button class="table-button compact-button" data-action="edit-income" data-material="${materialKey}" data-record-id="${item.id}" data-record-type="${item.type}">修改</button></td>`;
        tbody.appendChild(tr);
      });
      table.appendChild(tbody); tableWrap.appendChild(table); section.appendChild(tableWrap); card.appendChild(section);
    });
    card.querySelectorAll('[data-action="edit-income"]').forEach((button) => button.addEventListener('click', () => view.editor.openEditPreciousIncomeDialog(button.dataset.material, button.dataset.recordType, button.dataset.recordId)));
    return card;
  }
  function buildPreciousExpenseSubBlock(materialKey) {
    const material = view.core.getPreciousMaterialData(materialKey);
    const essenceMilestones = materialKey === 'sanctifyingEssence' ? view.core.getSanctifyingEssenceMilestones() : new Map();
    const totalAmount = material.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const card = document.createElement('section'); card.className = 'subcard';
    card.appendChild(createBlockHeader('支出', `${view.core.fmt(totalAmount)} 个`, `新增${view.core.getMaterialLabel(materialKey)}支出`, () => view.editor.openCreatePreciousExpenseDialog(materialKey)));
    if (!material.expenses.length) { const note = document.createElement('div'); note.className = 'empty-state'; note.textContent = '暂无支出记录'; card.appendChild(note); return card; }
    const groupedExpenses = groupExpensesByVersion(material.expenses);
    const pages = paginateExpenseGroups(groupedExpenses);
    const totalPages = pages.length;
    const currentPage = getExpensePage(materialKey, totalPages);
    const currentGroups = pages[currentPage - 1] || [];
    currentGroups.forEach(([versionId, items]) => {
      const group = document.createElement('div'); group.className = 'nested-group';
      const groupAmount = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const title = document.createElement('div'); title.className = 'nested-group-title'; title.textContent = `${view.core.getVersionLabel(versionId)} · ${view.core.fmt(groupAmount)} 个`; group.appendChild(title);
      const tableWrap = document.createElement('div'); tableWrap.className = 'table-wrap';
      const table = document.createElement('table'); table.className = 'expense-table'; table.innerHTML = '<colgroup><col class="expense-col-amount"><col class="expense-col-set"><col class="expense-col-slot"><col class="expense-col-stat"><col class="expense-col-action"></colgroup><thead><tr><th>数量</th><th>套装</th><th>部位</th><th>属性</th><th>操作</th></tr></thead>';
      const tbody = document.createElement('tbody');
      items.forEach((item) => {
        const tr = document.createElement('tr');
        const milestone = essenceMilestones.get(item.id);
        if (milestone) {
          tr.classList.add('expense-milestone', `expense-milestone-${milestone.type}`);
        }
        tr.innerHTML = `<td>${view.core.fmt(item.amount)}</td><td>${item.setName}</td><td>${item.slot}</td><td>${item.mainStat}</td><td><button class="table-button compact-button" data-action="edit-expense" data-material="${materialKey}" data-record-id="${item.id}">修改</button></td>`;
        tbody.appendChild(tr);
      });
      table.appendChild(tbody); tableWrap.appendChild(table); group.appendChild(tableWrap); card.appendChild(group);
    });
    if (totalPages > 1) {
      const pagination = document.createElement('div');
      pagination.className = 'pagination-row';
      if (currentPage > 1) {
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'ghost-button compact-button';
        prevBtn.textContent = '上一页';
        prevBtn.addEventListener('click', () => setExpensePage(materialKey, currentPage - 1));
        pagination.appendChild(prevBtn);
      }
      const pageInfo = document.createElement('div');
      pageInfo.className = 'history-summary';
      pageInfo.textContent = `${currentPage} / ${totalPages}`;
      pagination.appendChild(pageInfo);
      if (currentPage < totalPages) {
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'ghost-button compact-button';
        nextBtn.textContent = '下一页';
        nextBtn.addEventListener('click', () => setExpensePage(materialKey, currentPage + 1));
        pagination.appendChild(nextBtn);
      }
      card.appendChild(pagination);
    }
    card.querySelectorAll('[data-action="edit-expense"]').forEach((button) => button.addEventListener('click', () => view.editor.openEditPreciousExpenseDialog(button.dataset.material, button.dataset.recordId)));
    return card;
  }
  function buildPreciousMaterialBlock(materialKey) {
    const material = view.core.getPreciousMaterialData(materialKey);
    const incomeAmount = material.versionIncomeRecords.reduce((sum, record) => sum + record.entries.reduce((inner, entry) => inner + (Number(entry.amount) || 0), 0), 0)
      + material.otherIncomes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const expenseAmount = material.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const activePanel = state.preciousMobilePanelByMaterial[materialKey] || 'income';
    const block = document.createElement('article'); block.className = 'card precious-material-block';
    const materialHeader = createBlockHeader(view.core.getMaterialLabel(materialKey));
    if (materialKey === 'sanctifyingEssence') materialHeader.querySelector('.block-header-left').appendChild(createSanctifyingEssenceProgress());
    block.appendChild(materialHeader);
    block.appendChild(createMaterialTabs(materialKey, activePanel, { income: incomeAmount, expense: expenseAmount }));
    const grid = document.createElement('div'); grid.className = 'grid cards-2 precious-material-grid';
    const incomeBlock = buildPreciousIncomeSubBlock(materialKey);
    incomeBlock.classList.add('precious-material-panel');
    incomeBlock.dataset.panel = 'income';
    incomeBlock.hidden = activePanel !== 'income';
    const expenseBlock = buildPreciousExpenseSubBlock(materialKey);
    expenseBlock.classList.add('precious-material-panel');
    expenseBlock.dataset.panel = 'expense';
    expenseBlock.hidden = activePanel !== 'expense';
    grid.appendChild(incomeBlock); grid.appendChild(expenseBlock); block.appendChild(grid); return block;
  }

  function rerenderPrecious() {
    const { preciousSection, PRECIOUS_MATERIALS } = view.core;
    preciousSection.innerHTML = '';
    const hasRecords = PRECIOUS_MATERIALS.some((material) => {
      const materialData = view.core.getPreciousMaterialData(material.key);
      return materialData.versionIncomeRecords.length || materialData.otherIncomes.length || materialData.expenses.length;
    });
    if (!hasRecords) {
      preciousSection.innerHTML = `<div class="card landing-card"><div class="landing-badge">贵重资源</div><h2>现在就可以开始</h2><p>你可以直接新增收入记录、下载模板、上传已有 JSON，或者先加载示例数据看看页面结构。</p><div class="tools-actions landing-actions"><button id="precious-empty-download-template" class="ghost-button compact-button" type="button">下载模板</button><button id="precious-empty-load-sample" class="ghost-button compact-button" type="button">加载示例数据</button><button id="empty-add-income" class="primary-button compact-button" type="button">新增收入</button></div></div>`;
      preciousSection.querySelector('#precious-empty-download-template')?.addEventListener('click', () => view.root.querySelector('[data-module-action="template"]').click());
      preciousSection.querySelector('#precious-empty-load-sample')?.addEventListener('click', () => view.root.querySelector('[data-module-action="sample"]').click());
      preciousSection.querySelector('#empty-add-income')?.addEventListener('click', () => view.editor.openCreatePreciousIncomeDialog());
      return;
    }
    const statGrid = document.createElement('div');
    statGrid.className = 'grid cards-2 precious-stat-shell';
    for (const { key } of PRECIOUS_MATERIALS) statGrid.appendChild(buildPreciousStatCard(key));
    preciousSection.appendChild(statGrid);
    for (const { key } of PRECIOUS_MATERIALS) preciousSection.appendChild(buildPreciousMaterialBlock(key));
  }

  return {
    rerenderPrecious,
    buildPreciousRecordId,
    getLatestExpenseVersionId,
    getVersionGroups,
  };
};
