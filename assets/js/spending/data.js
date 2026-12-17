'use strict';

GenshinLog.shared.spendingData = (() => {
  const SPENDING_DATA_TYPE = 'spending-history';
  const SPENDING_FIXED_PURCHASES = [
    { key: 'welkinMoon', label: '空月祝福', unitPrice: 30 },
    { key: 'gnosticHymn', label: '珍珠纪行', unitPrice: 68 },
    { key: 'gnosticChorus', label: '珍珠之歌', unitPrice: 128 },
    { key: 'firstTopUp', label: '首充', unitPrice: 1308 },
  ];

  function normalizeNonNegativeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : 0;
  }

  function normalizeFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  function normalizeCount(value) {
    return Math.floor(normalizeNonNegativeNumber(value));
  }

  function buildSpendingTemplateData() {
    return {
      dataType: SPENDING_DATA_TYPE,
      schemaVersion: 1,
      fixedCounts: SPENDING_FIXED_PURCHASES.reduce((result, item) => {
        result[item.key] = 0;
        return result;
      }, {}),
      fixedUpdateTimes: SPENDING_FIXED_PURCHASES.reduce((result, item) => {
        result[item.key] = null;
        return result;
      }, {}),
      otherItems: [],
      incentiveItems: [],
    };
  }

  function normalizeSpendingData(raw) {
    const fixedCounts = {};
    const fixedUpdateTimes = {};
    SPENDING_FIXED_PURCHASES.forEach((item) => {
      fixedCounts[item.key] = normalizeCount(raw?.fixedCounts?.[item.key]);
      fixedUpdateTimes[item.key] = raw?.fixedUpdateTimes?.[item.key] ?? null;
    });

    const otherItems = Array.isArray(raw?.otherItems)
      ? raw.otherItems.map((item, index) => ({
        id: String(item?.id ?? `other-${index + 1}`),
        name: String(item?.name ?? '').trim(),
        amount: normalizeFiniteNumber(item?.amount),
        primogems: normalizeCount(item?.primogems),
        updateTime: item?.updateTime ?? null,
      })).filter((item) => item.name)
      : [];

    const incentiveItems = Array.isArray(raw?.incentiveItems)
      ? raw.incentiveItems.map((item, index) => ({
        id: String(item?.id ?? `incentive-${index + 1}`),
        name: String(item?.name ?? '').trim(),
        primogems: normalizeCount(item?.primogems),
        cost: normalizeFiniteNumber(item?.cost),
        updateTime: item?.updateTime ?? null,
      })).filter((item) => item.name)
      : [];

    return { dataType: SPENDING_DATA_TYPE, schemaVersion: 1, fixedCounts, fixedUpdateTimes, otherItems, incentiveItems };
  }

  function validateAndNormalizeSpendingData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('JSON 根节点必须是对象。');
    if (raw.dataType !== SPENDING_DATA_TYPE) {
      throw new Error(`JSON 数据类型不匹配：氪金历史页仅支持 dataType: ${SPENDING_DATA_TYPE}。`);
    }
    if (raw.schemaVersion !== 1) throw new Error('当前氪金历史页仅支持 schemaVersion: 1 的 JSON。');
    if (!raw.fixedCounts || typeof raw.fixedCounts !== 'object' || Array.isArray(raw.fixedCounts)) {
      throw new Error('该文件不是有效的氪金历史 JSON：缺少 fixedCounts 对象。');
    }
    if (raw.fixedUpdateTimes !== undefined && (!raw.fixedUpdateTimes || typeof raw.fixedUpdateTimes !== 'object' || Array.isArray(raw.fixedUpdateTimes))) {
      throw new Error('该文件不是有效的氪金历史 JSON：fixedUpdateTimes 必须是对象。');
    }
    if (!Array.isArray(raw.otherItems)) throw new Error('该文件不是有效的氪金历史 JSON：缺少 otherItems 数组。');
    if (!Array.isArray(raw.incentiveItems)) throw new Error('该文件不是有效的氪金历史 JSON：缺少 incentiveItems 数组。');
    return normalizeSpendingData(raw);
  }

  function buildSampleSpendingData() {
    const now = new Date().toISOString();
    return {
      dataType: SPENDING_DATA_TYPE,
      schemaVersion: 1,
      fixedCounts: {
        welkinMoon: 12,
        gnosticHymn: 4,
        gnosticChorus: 1,
        firstTopUp: 1,
      },
      fixedUpdateTimes: {
        welkinMoon: now,
        gnosticHymn: now,
        gnosticChorus: now,
        firstTopUp: now,
      },
      otherItems: [
        { id: 'sample-other-1', name: '创世结晶补充', amount: 198, primogems: 1980, updateTime: now },
        { id: 'sample-other-2', name: '联动礼包', amount: 68, primogems: 680, updateTime: now },
      ],
      incentiveItems: [
        { id: 'sample-incentive-1', name: '平台活动返利', primogems: 3280, cost: 100, updateTime: now },
        { id: 'sample-incentive-2', name: '线下活动奖励', primogems: 1600, cost: 50, updateTime: now },
      ],
    };
  }

  return {
    buildSample: buildSampleSpendingData,
    SPENDING_FIXED_PURCHASES, normalizeNonNegativeNumber, normalizeFiniteNumber, normalizeCount, buildSpendingTemplateData,
    validate: validateAndNormalizeSpendingData,
  };
})();
