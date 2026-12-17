'use strict';

GenshinLog.precious.editor = (view) => {
  const { root, state } = view;

  function getVersionDisplayText(selectionState) { const version = view.core.getVersionMap().get(selectionState?.versionId); return version ? version.label : '请选择版本'; }
  function syncVersionTriggerText() { if (view.core.preciousExpenseVersionTriggerText) view.core.preciousExpenseVersionTriggerText.textContent = getVersionDisplayText(state.preciousExpenseSelection); }
  function closeVersionPickerDialog() { if (!view.core.versionPickerDialog?.open) return; view.core.versionPickerDialog.close(); state.activeVersionPickerTarget = null; state.versionPickerMode = 'select'; view.core.syncBodyDialogState(); }
  function openVersionPickerDialog(target) {
    state.activeVersionPickerTarget = target;
    state.versionPickerMode = target === 'income' ? 'edit' : 'select';
    view.core.versionPickerDialogTitle.textContent = target === 'income' ? '编辑版本数量' : '选择版本';
    view.core.versionPickerSelectShell.hidden = false;
    view.core.versionPickerEditShell.hidden = state.versionPickerMode !== 'edit';
    const selectionState = target === 'income' ? state.preciousIncomeSelection : state.preciousExpenseSelection;
    renderCascadePicker(view.core.versionPickerGroupList, view.core.versionPickerVersionList, selectionState);
    syncVersionPickerEditShell();
    view.core.versionPickerDialog.showModal();
    view.core.syncBodyDialogState();
  }
  function renderCascadePicker(groupContainer, versionContainer, selectionState) {
    const groups = view.rendering.getVersionGroups();
    if (!selectionState.group) selectionState.group = groups[0]?.[0] ?? '';
    const currentGroupEntry = groups.find(([name]) => name === selectionState.group) || groups[0];
    if (currentGroupEntry && !currentGroupEntry[1].some((item) => item.id === selectionState.versionId)) selectionState.versionId = currentGroupEntry[1][0]?.id ?? '';
    groupContainer.innerHTML = '';
    groups.forEach(([groupName]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = selectionState.group === groupName ? 'cascade-item is-active' : 'cascade-item';
      button.textContent = groupName;
      button.addEventListener('click', () => {
        selectionState.group = groupName;
        selectionState.versionId = '';
        renderCascadePicker(groupContainer, versionContainer, selectionState);
        if (state.versionPickerMode === 'select') syncVersionTriggerText();
        else syncVersionPickerEditShell();
      });
      groupContainer.appendChild(button);
    });
    const activeGroup = groups.find(([name]) => name === selectionState.group) || currentGroupEntry;
    versionContainer.innerHTML = '';
    (activeGroup?.[1] || []).forEach((version) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = selectionState.versionId === version.id ? 'cascade-item is-active' : 'cascade-item';
      button.textContent = version.label;
      button.addEventListener('click', () => {
        selectionState.versionId = version.id;
        renderCascadePicker(groupContainer, versionContainer, selectionState);
        if (state.versionPickerMode === 'select') { syncVersionTriggerText(); closeVersionPickerDialog(); }
        else syncVersionPickerEditShell();
      });
      versionContainer.appendChild(button);
    });
    selectionState.group = activeGroup?.[0] || '';
    selectionState.versionId = selectionState.versionId || activeGroup?.[1]?.[0]?.id || '';
  }
  function syncVersionPickerEditShell() {
    if (state.versionPickerMode !== 'edit') return;
    view.core.versionPickerEditorLabel.textContent = `数量（${getVersionDisplayText(state.preciousIncomeSelection)}）`;
    const entry = state.draftIncomeVersionEntries.find((item) => item.versionId === state.preciousIncomeSelection.versionId);
    view.core.versionPickerEditorInput.value = Number.isFinite(entry?.amount) ? String(entry.amount) : '';
    view.core.versionPickerEditorHint.textContent = '';
    renderVersionPickerEditList();
  }
  function renderVersionPickerEditList() {
    if (state.versionPickerMode !== 'edit') return;
    view.core.versionPickerEditList.innerHTML = '';
    if (!state.draftIncomeVersionEntries.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '尚未录入任何版本数量';
      view.core.versionPickerEditList.appendChild(empty);
      return;
    }
    state.draftIncomeVersionEntries.slice().sort((a, b) => view.core.compareVersionGroup(view.core.getVersionMap().get(a.versionId)?.sortKey, view.core.getVersionMap().get(b.versionId)?.sortKey)).forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'version-entry-chip compact-chip';
      row.innerHTML = `<span>${view.core.getVersionLabel(entry.versionId)}·${view.core.fmt(entry.amount)}</span>`;
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'chip-close-button';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        state.draftIncomeVersionEntries = state.draftIncomeVersionEntries.filter((item) => item.versionId !== entry.versionId);
        renderVersionPickerEditList();
        syncIncomeVersionSummary();
      });
      row.appendChild(removeBtn);
      view.core.versionPickerEditList.appendChild(row);
    });
  }
  function syncIncomeVersionSummary() {
    const summaryNode = root.querySelector('#precious-income-version-summary');
    if (!summaryNode) return;
    summaryNode.textContent = state.draftIncomeVersionEntries.length ? `已记录 ${view.core.fmt(state.draftIncomeVersionEntries.length)} 个版本` : '尚未填写版本数量';
  }
  function renderIncomeModeFields(mode) {
    if (mode === 'version') {
      view.core.preciousIncomeModeFields.innerHTML = `<div class="form-span-2 income-mode-block"><div class="income-mode-title">版本数量</div><div class="version-inline-summary compact-summary" id="precious-income-version-summary">${state.draftIncomeVersionEntries.length ? `已记录 ${view.core.fmt(state.draftIncomeVersionEntries.length)} 个版本` : '尚未填写版本数量'}</div></div>`;
    } else {
      view.core.preciousIncomeModeFields.innerHTML = `<div class="form-span-2 inline-fields"><label><span>周期</span><input id="precious-income-cycle-label-input" name="cycleLabel" /></label><label><span>数量</span><input id="precious-income-amount-input" name="amount" type="number" min="1" /></label></div>`;
    }
  }
  function syncIncomeDialogFields() {
    if (!state.preciousIncomeEditing) return;
    const materialKey = view.core.preciousIncomeMaterialInput.value;
    const editingRecordId = state.preciousIncomeEditing.type === 'version' ? state.preciousIncomeEditing.recordId : null;
    const versionSources = view.core.getAvailableVersionIncomeSourceOptions(materialKey, editingRecordId);
    const otherSources = view.core.PRECIOUS_OTHER_INCOME_SOURCE_OPTIONS[materialKey] ?? [];
    const allSources = [
      ...versionSources.map((item) => ({ value: item.key, label: item.label, mode: 'version' })),
      ...otherSources.map((value) => ({ value, label: value, mode: 'other' })),
    ].sort((a, b) => view.core.getIncomeSourceSortIndex(a.value) - view.core.getIncomeSourceSortIndex(b.value) || a.label.localeCompare(b.label, 'zh-CN'));
    const previousValue = view.core.preciousIncomeSourceInput.value;
    view.core.preciousIncomeSourceInput.innerHTML = '';
    allSources.forEach((item) => {
      const option = document.createElement('option');
      option.value = item.value;
      option.textContent = item.label;
      option.dataset.mode = item.mode;
      view.core.preciousIncomeSourceInput.appendChild(option);
    });
    if (allSources.some((item) => item.value === previousValue)) view.core.preciousIncomeSourceInput.value = previousValue;
    else if (state.preciousIncomeEditing.mode === 'edit') {
      if (state.preciousIncomeEditing.type === 'version') {
        const record = findPreciousVersionIncomeRecord(state.preciousIncomeEditing.materialKey, state.preciousIncomeEditing.recordId);
        view.core.preciousIncomeSourceInput.value = record?.sourceKey ?? allSources[0]?.value ?? '';
      } else {
        const record = findPreciousOtherIncome(state.preciousIncomeEditing.materialKey, state.preciousIncomeEditing.recordId);
        view.core.preciousIncomeSourceInput.value = record?.source ?? allSources[0]?.value ?? '';
      }
    } else view.core.preciousIncomeSourceInput.value = allSources[0]?.value ?? '';

    const mode = view.core.getIncomeSourceMode(materialKey, view.core.preciousIncomeSourceInput.value);
    renderIncomeModeFields(mode);
    if (mode === 'version') {
      root.querySelector('#precious-income-version-summary')?.addEventListener('click', () => openVersionPickerDialog('income'));
      syncIncomeVersionSummary();
    } else {
      const cycleInput = root.querySelector('#precious-income-cycle-label-input');
      const amountInput = root.querySelector('#precious-income-amount-input');
      if (state.preciousIncomeEditing.mode === 'edit' && state.preciousIncomeEditing.type === 'other') {
        const record = findPreciousOtherIncome(state.preciousIncomeEditing.materialKey, state.preciousIncomeEditing.recordId);
        if (record) {
          cycleInput.value = record.cycleLabel ?? '';
          amountInput.value = String(record.amount ?? '');
        }
      }
    }
  }
  function saveVersionPickerEditEntry() {
    const versionId = state.preciousIncomeSelection.versionId;
    const amount = Number(view.core.versionPickerEditorInput.value);
    if (!view.core.getVersionMap().has(versionId)) throw new Error('请选择具体版本。');
    if (!Number.isFinite(amount) || amount < 0) throw new Error('版本数量必须大于等于 0。');
    const index = state.draftIncomeVersionEntries.findIndex((item) => item.versionId === versionId);
    if (index >= 0) state.draftIncomeVersionEntries.splice(index, 1, { versionId, amount });
    else state.draftIncomeVersionEntries.push({ versionId, amount });
    renderVersionPickerEditList();
    syncIncomeVersionSummary();
  }
  function syncExpenseAmountBySelection() {
    const materialKey = view.core.preciousExpenseMaterialInput?.value;
    const slot = view.core.preciousExpenseSlotInput?.value;
    const amount = view.core.EXPENSE_AMOUNT_BY_MATERIAL_AND_SLOT[materialKey]?.[slot];
    if (view.core.preciousExpenseAmountInput && Number.isFinite(amount)) view.core.preciousExpenseAmountInput.value = String(amount);
  }
  function refreshExpenseMainStatOptions(selectedSlot, selectedMainStat = '') {
    view.core.preciousExpenseMainStatInput.innerHTML = '';
    (view.core.ARTIFACT_MAIN_STATS_BY_SLOT[selectedSlot] || []).forEach((value, index) => {
      const option = document.createElement('option'); option.value = value; option.textContent = value; option.selected = selectedMainStat ? value === selectedMainStat : index === 0; view.core.preciousExpenseMainStatInput.appendChild(option);
    });
  }
  function populateExpenseSlotOptions(selectedSlot = '生之花') {
    view.core.preciousExpenseSlotInput.innerHTML = '';
    view.core.ARTIFACT_SLOT_OPTIONS.forEach((slot) => {
      const option = document.createElement('option'); option.value = slot; option.textContent = slot; option.selected = slot === selectedSlot; view.core.preciousExpenseSlotInput.appendChild(option);
    });
    refreshExpenseMainStatOptions(selectedSlot);
    syncExpenseAmountBySelection();
  }
  function syncExpenseSetNameInput() {
    if (!view.core.preciousExpenseSetNameInput) return;
    const options = view.core.PRECIOUS_MATERIALS
      .flatMap((material) => view.core.getPreciousMaterialData(material.key).expenseSetOptions || [])
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .sort((a, b) => a.localeCompare(b, 'zh-CN'));
    const currentValue = view.core.preciousExpenseSetNameInput.value;
    view.core.preciousExpenseSetNameInput.setAttribute('list', 'precious-expense-set-options');
    let datalist = root.querySelector('#precious-expense-set-options');
    if (!datalist) {
      datalist = document.createElement('datalist');
      datalist.id = 'precious-expense-set-options';
      view.core.preciousExpenseSetNameInput.parentElement?.appendChild(datalist);
    }
    datalist.innerHTML = '';
    options.forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      datalist.appendChild(option);
    });
    view.core.preciousExpenseSetNameInput.value = currentValue;
  }
  function findPreciousVersionIncomeRecord(materialKey, recordId) { return view.core.getPreciousMaterialData(materialKey).versionIncomeRecords.find((item) => item.id === recordId) ?? null; }
  function findPreciousOtherIncome(materialKey, recordId) { return view.core.getPreciousMaterialData(materialKey).otherIncomes.find((item) => item.id === recordId) ?? null; }
  function findPreciousExpense(materialKey, recordId) { return view.core.getPreciousMaterialData(materialKey).expenses.find((item) => item.id === recordId) ?? null; }
  function openCreatePreciousIncomeDialog(defaultMaterialKey = 'sanctifyingUnction') {
    state.preciousIncomeEditing = { mode: 'create', type: 'version', materialKey: defaultMaterialKey, recordId: null };
    state.draftIncomeVersionEntries = []; state.preciousIncomeSelection = { group: view.rendering.getVersionGroups()[0]?.[0] ?? '', versionId: '' };
    view.core.preciousIncomeTitle.textContent = '新增收入记录'; view.core.preciousIncomeDeleteBtn.style.display = 'none'; view.core.preciousIncomeMaterialInput.value = defaultMaterialKey; view.core.preciousIncomeNoteInput.value = ''; syncIncomeDialogFields(); view.core.preciousIncomeDialog.showModal(); view.core.syncBodyDialogState();
  }
  function openEditPreciousIncomeDialog(materialKey, type, recordId) {
    if (type === 'version') {
      const record = findPreciousVersionIncomeRecord(materialKey, recordId); if (!record) return;
      state.preciousIncomeEditing = { mode: 'edit', type, materialKey, recordId }; state.draftIncomeVersionEntries = view.core.cloneData(record.entries || []); state.preciousIncomeSelection = { group: view.rendering.getVersionGroups()[0]?.[0] ?? '', versionId: state.draftIncomeVersionEntries[0]?.versionId ?? '' };
      view.core.preciousIncomeTitle.textContent = '修改收入记录'; view.core.preciousIncomeDeleteBtn.style.display = ''; view.core.preciousIncomeMaterialInput.value = materialKey; view.core.preciousIncomeNoteInput.value = record.note ?? ''; syncIncomeDialogFields(); view.core.preciousIncomeSourceInput.value = record.sourceKey; syncIncomeDialogFields();
    } else {
      const record = findPreciousOtherIncome(materialKey, recordId); if (!record) return;
      state.preciousIncomeEditing = { mode: 'edit', type, materialKey, recordId }; state.draftIncomeVersionEntries = []; state.preciousIncomeSelection = { group: view.rendering.getVersionGroups()[0]?.[0] ?? '', versionId: '' };
      view.core.preciousIncomeTitle.textContent = '修改收入记录'; view.core.preciousIncomeDeleteBtn.style.display = ''; view.core.preciousIncomeMaterialInput.value = materialKey; view.core.preciousIncomeNoteInput.value = record.note ?? ''; syncIncomeDialogFields(); view.core.preciousIncomeSourceInput.value = record.source; syncIncomeDialogFields();
    }
    view.core.preciousIncomeDialog.showModal(); view.core.syncBodyDialogState();
  }
  function normalizePreciousIncomeInput() {
    const materialKey = view.core.preciousIncomeMaterialInput.value; const sourceValue = view.core.preciousIncomeSourceInput.value.trim();
    if (!view.core.PRECIOUS_MATERIALS.some((item) => item.key === materialKey)) throw new Error('收入材料不合法。');
    if (!sourceValue) throw new Error('来源不能为空。');
    const mode = view.core.getIncomeSourceMode(materialKey, sourceValue);
    if (mode === 'version') {
      if (!view.core.getVersionIncomeSourceOptions(materialKey).some((item) => item.key === sourceValue)) throw new Error('版本来源不合法。');
      if (!state.draftIncomeVersionEntries.length) throw new Error('请先录入版本数量。');
      return { type: 'version', materialKey, sourceKey: sourceValue, note: view.core.preciousIncomeNoteInput.value.trim(), updateTime: new Date().toISOString(), entries: view.core.cloneData(state.draftIncomeVersionEntries) };
    }
    const cycleLabel = root.querySelector('#precious-income-cycle-label-input')?.value.trim();
    const amount = Number(root.querySelector('#precious-income-amount-input')?.value);
    if (!cycleLabel) throw new Error('周期不能为空。'); if (!Number.isFinite(amount) || amount <= 0) throw new Error('收入数量必须大于 0。');
    return { type: 'other', materialKey, source: sourceValue, cycleLabel, amount, note: view.core.preciousIncomeNoteInput.value.trim(), updateTime: new Date().toISOString() };
  }
  function savePreciousIncome() {
    const input = normalizePreciousIncomeInput();
    if (input.type === 'version') {
      const list = view.core.getPreciousMaterialData(input.materialKey).versionIncomeRecords;
      if (state.preciousIncomeEditing.mode === 'create') {
        const duplicate = list.find((item) => item.sourceKey === input.sourceKey); if (duplicate) throw new Error('该版本来源已存在，请直接修改原记录。');
        list.push({ id: view.rendering.buildPreciousRecordId('precious-version-income'), sourceKey: input.sourceKey, note: input.note, updateTime: input.updateTime, entries: input.entries });
      } else {
        const index = list.findIndex((item) => item.id === state.preciousIncomeEditing.recordId); if (index < 0) throw new Error('未找到要修改的版本来源收入记录。');
        const duplicate = list.find((item, itemIndex) => item.sourceKey === input.sourceKey && itemIndex !== index); if (duplicate) throw new Error('该版本来源已存在，请避免重复。');
        const previous = list[index]; list.splice(index, 1, { ...previous, sourceKey: input.sourceKey, note: input.note, updateTime: input.updateTime, entries: input.entries });
      }
    } else {
      const list = view.core.getPreciousMaterialData(input.materialKey).otherIncomes;
      if (state.preciousIncomeEditing.mode === 'create') list.push({ id: view.rendering.buildPreciousRecordId('precious-other-income'), ...input });
      else {
        const index = list.findIndex((item) => item.id === state.preciousIncomeEditing.recordId); if (index < 0) throw new Error('未找到要修改的其他来源收入记录。');
        const previous = list[index]; list.splice(index, 1, { ...previous, ...input });
      }
    }
    state.preciousDirty = true; view.core.persistPreciousSnapshot(); view.rendering.rerenderPrecious(); view.core.updateDirtyIndicator();
  }
  function deletePreciousIncome() {
    if (!state.preciousIncomeEditing) return;
    if (state.preciousIncomeEditing.type === 'version') {
      const list = view.core.getPreciousMaterialData(state.preciousIncomeEditing.materialKey).versionIncomeRecords; const index = list.findIndex((item) => item.id === state.preciousIncomeEditing.recordId); if (index >= 0) list.splice(index, 1);
    } else {
      const list = view.core.getPreciousMaterialData(state.preciousIncomeEditing.materialKey).otherIncomes; const index = list.findIndex((item) => item.id === state.preciousIncomeEditing.recordId); if (index >= 0) list.splice(index, 1);
    }
    state.preciousDirty = true; view.core.persistPreciousSnapshot(); view.rendering.rerenderPrecious(); view.core.updateDirtyIndicator();
  }
  function openCreatePreciousExpenseDialog(defaultMaterialKey = 'sanctifyingUnction') {
    state.preciousExpenseEditing = { mode: 'create', materialKey: defaultMaterialKey, recordId: null };
    const latestVersionId = view.rendering.getLatestExpenseVersionId(defaultMaterialKey);
    const latestVersion = view.core.getVersionMap().get(latestVersionId);
    state.preciousExpenseSelection = { group: latestVersion?.group ?? view.rendering.getVersionGroups()[0]?.[0] ?? '', versionId: latestVersionId };
    view.core.preciousExpenseTitle.textContent = '新增支出记录'; view.core.preciousExpenseDeleteBtn.style.display = 'none'; view.core.preciousExpenseMaterialInput.value = defaultMaterialKey; syncVersionTriggerText(); view.core.preciousExpenseAmountInput.value = ''; view.core.preciousExpenseSetNameInput.value = ''; view.core.preciousExpenseNoteInput.value = ''; populateExpenseSlotOptions('生之花'); syncExpenseSetNameInput(); view.core.preciousExpenseDialog.showModal(); view.core.syncBodyDialogState();
  }
  function openEditPreciousExpenseDialog(materialKey, recordId) {
    const record = findPreciousExpense(materialKey, recordId); if (!record) return;
    const version = view.core.getVersionMap().get(record.versionId); state.preciousExpenseEditing = { mode: 'edit', materialKey, recordId }; state.preciousExpenseSelection = { group: version?.group ?? view.rendering.getVersionGroups()[0]?.[0] ?? '', versionId: record.versionId };
    view.core.preciousExpenseTitle.textContent = '修改支出记录'; view.core.preciousExpenseDeleteBtn.style.display = ''; view.core.preciousExpenseMaterialInput.value = materialKey; syncVersionTriggerText(); view.core.preciousExpenseSetNameInput.value = record.setName ?? ''; populateExpenseSlotOptions(record.slot ?? '生之花'); refreshExpenseMainStatOptions(record.slot ?? '生之花', record.mainStat ?? '生命'); syncExpenseAmountBySelection(); syncExpenseSetNameInput(); view.core.preciousExpenseNoteInput.value = record.note ?? ''; view.core.preciousExpenseDialog.showModal(); view.core.syncBodyDialogState();
  }
  function normalizePreciousExpenseInput() {
    const materialKey = view.core.preciousExpenseMaterialInput.value; const amount = Number(view.core.preciousExpenseAmountInput.value); const versionId = state.preciousExpenseSelection.versionId; const setName = view.core.preciousExpenseSetNameInput.value.trim(); const slot = view.core.preciousExpenseSlotInput.value; const mainStat = view.core.preciousExpenseMainStatInput.value;
    if (!view.core.PRECIOUS_MATERIALS.some((item) => item.key === materialKey)) throw new Error('支出材料不合法。'); if (!Number.isFinite(amount) || amount <= 0) throw new Error('支出数量必须大于 0。'); if (!view.core.getVersionMap().has(versionId)) throw new Error('请选择版本。'); if (!setName) throw new Error('圣遗物套装不能为空。'); if (!view.core.ARTIFACT_SLOT_OPTIONS.includes(slot)) throw new Error('圣遗物部位不合法。'); if (!(view.core.ARTIFACT_MAIN_STATS_BY_SLOT[slot] || []).includes(mainStat)) throw new Error('该部位下属性不合法。');
    return { materialKey, versionId, amount, setName, slot, mainStat, note: view.core.preciousExpenseNoteInput.value.trim(), updateTime: new Date().toISOString() };
  }
  function savePreciousExpense() {
    const input = normalizePreciousExpenseInput();

    if (state.preciousExpenseEditing.mode === 'create') {
      const expense = { id: view.rendering.buildPreciousRecordId('precious-expense'), ...input };
      view.core.getPreciousMaterialData(input.materialKey).expenses.push(expense);
      if (input.materialKey === 'sanctifyingEssence') {
        const milestone = view.core.getSanctifyingEssenceMilestones().get(expense.id);
        if (milestone) expense.note = milestone.note;
      }
    } else {
      const oldList = view.core.getPreciousMaterialData(state.preciousExpenseEditing.materialKey).expenses;
      const index = oldList.findIndex((item) => item.id === state.preciousExpenseEditing.recordId);
      if (index < 0) throw new Error('未找到要修改的支出记录。');
      const updatedExpense = { ...oldList[index], ...input };
      if (input.materialKey === state.preciousExpenseEditing.materialKey) oldList.splice(index, 1, updatedExpense);
      else {
        oldList.splice(index, 1);
        view.core.getPreciousMaterialData(input.materialKey).expenses.push(updatedExpense);
      }
    }
    const expenseSetOptions = view.core.getPreciousMaterialData(input.materialKey).expenseSetOptions || [];
    if (!expenseSetOptions.includes(input.setName)) {
      expenseSetOptions.push(input.setName);
      expenseSetOptions.sort((a, b) => a.localeCompare(b, 'zh-CN'));
      view.core.getPreciousMaterialData(input.materialKey).expenseSetOptions = expenseSetOptions;
    }
    state.preciousDirty = true; view.core.persistPreciousSnapshot(); view.rendering.rerenderPrecious(); view.core.updateDirtyIndicator();
  }
  function deletePreciousExpense() {
    const list = view.core.getPreciousMaterialData(state.preciousExpenseEditing.materialKey).expenses; const index = list.findIndex((item) => item.id === state.preciousExpenseEditing.recordId); if (index >= 0) list.splice(index, 1);
    state.preciousDirty = true; view.core.persistPreciousSnapshot(); view.rendering.rerenderPrecious(); view.core.updateDirtyIndicator();
  }

  return {
    closeVersionPickerDialog,
    deletePreciousExpense,
    deletePreciousIncome,
    openCreatePreciousExpenseDialog,
    openCreatePreciousIncomeDialog,
    openEditPreciousExpenseDialog,
    openEditPreciousIncomeDialog,
    openVersionPickerDialog,
    populateExpenseSlotOptions,
    refreshExpenseMainStatOptions,
    savePreciousExpense,
    savePreciousIncome,
    saveVersionPickerEditEntry,
    syncExpenseAmountBySelection,
    syncExpenseSetNameInput,
    syncIncomeDialogFields,
  };
};
