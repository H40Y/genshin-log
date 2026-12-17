'use strict';

GenshinLog.shared.wishData = (() => {
  const BANNERS = [
    { key: 'standard', label: '常驻池', subtitle: '常驻 / 奔行世间', gachaType: 200 },
    { key: 'limitedCharacter', label: '限定角色池', subtitle: '活动角色祈愿', gachaType: 301 },
    { key: 'limitedWeapon', label: '限定武器池', subtitle: '神铸赋形', gachaType: 302 },
  ];

  const WISH_DATA_TYPE = 'wish-history';

  function buildTemplateData() {
    return {
      dataType: WISH_DATA_TYPE,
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

  function normalizeBannerData(bannerKey, bannerData) {
    const totalPulls = Number(bannerData?.totalPulls ?? 0);
    const fiveStarHistory = Array.isArray(bannerData?.fiveStarHistory)
      ? bannerData.fiveStarHistory
          .map((item, index) => ({
            id: item?.id ?? `${bannerKey}-${item?.pullIndex ?? index + 1}-${index}`,
            pullIndex: Number(item?.pullIndex ?? 0),
            time: item?.time ?? null,
            itemName: item?.itemName ?? '未命名',
            itemType: item?.itemType ?? '角色',
            resultType: item?.resultType ?? (bannerKey === 'standard' ? 'off-banner' : 'unknown'),
            capturingRadiance: item?.capturingRadiance ?? null,
            pullVersion: item?.pullVersion
              ? {
                  label: item.pullVersion.label ?? '',
                  group: item.pullVersion.group ?? null,
                }
              : null,
            source: item?.source ?? 'manual',
          }))
          .sort((a, b) => a.pullIndex - b.pullIndex)
      : [];

    const fourStarPullIndices = {
      character: Array.isArray(bannerData?.fourStarPullIndices?.character)
        ? bannerData.fourStarPullIndices.character.map((value) => Number(value)).filter((value) => Number.isFinite(value))
        : [],
      weapon: Array.isArray(bannerData?.fourStarPullIndices?.weapon)
        ? bannerData.fourStarPullIndices.weapon.map((value) => Number(value)).filter((value) => Number.isFinite(value))
        : [],
    };

    return {
      totalPulls,
      fiveStarHistory,
      fourStarPullIndices,
    };
  }

  function validateAndNormalizeData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('JSON 根节点必须是对象。');
    }

    if (raw.dataType !== WISH_DATA_TYPE) {
      throw new Error(`JSON 数据类型不匹配：抽卡记录页仅支持 dataType: ${WISH_DATA_TYPE}。`);
    }

    if (raw.schemaVersion !== 4) {
      throw new Error('当前抽卡记录页仅支持 schemaVersion: 4 的 JSON。');
    }

    if (!raw.wishData || typeof raw.wishData !== 'object' || Array.isArray(raw.wishData)) {
      throw new Error('该文件不是有效的抽卡记录 JSON：缺少 wishData 对象。');
    }

    const normalizedWishData = {};

    BANNERS.forEach((banner) => {
      const bannerData = raw.wishData[banner.key];
      if (!bannerData || typeof bannerData !== 'object' || Array.isArray(bannerData)) {
        throw new Error(`该文件不是有效的抽卡记录 JSON：缺少池子数据 ${banner.key}。`);
      }
      normalizedWishData[banner.key] = normalizeBannerData(banner.key, bannerData);
    });

    return {
      dataType: WISH_DATA_TYPE,
      schemaVersion: 4,
      wishData: normalizedWishData,
    };
  }

  function buildSampleData() {
    const sampleData = buildTemplateData();
    sampleData.wishData.standard.totalPulls = 80;
    sampleData.wishData.standard.fiveStarHistory = [
      {
        id: 'standard-80',
        pullIndex: 80,
        time: null,
        itemName: '刻晴',
        itemType: '角色',
        resultType: 'off-banner',
        capturingRadiance: null,
        pullVersion: null,
        source: 'manual',
      },
    ];
    sampleData.wishData.limitedCharacter.totalPulls = 160;
    sampleData.wishData.limitedCharacter.fiveStarHistory = [
      {
        id: 'limitedCharacter-75',
        pullIndex: 75,
        time: null,
        itemName: '迪卢克',
        itemType: '角色',
        resultType: 'off-banner',
        capturingRadiance: null,
        pullVersion: { label: '5.6', group: '5.6.0' },
        source: 'manual',
      },
      {
        id: 'limitedCharacter-152',
        pullIndex: 152,
        time: null,
        itemName: '爱可菲',
        itemType: '角色',
        resultType: 'up',
        capturingRadiance: false,
        pullVersion: { label: '5.6', group: '5.6.0' },
        source: 'manual',
      },
    ];
    sampleData.wishData.limitedWeapon.totalPulls = 70;
    sampleData.wishData.limitedWeapon.fiveStarHistory = [
      {
        id: 'limitedWeapon-63',
        pullIndex: 63,
        time: null,
        itemName: '香韵奏者',
        itemType: '武器',
        resultType: 'up',
        capturingRadiance: null,
        pullVersion: { label: '5.6', group: '5.6.0' },
        source: 'manual',
      },
    ];
    return sampleData;
  }

  return {
    buildSample: buildSampleData,
    BANNERS, buildTemplateData,
    validate: validateAndNormalizeData,
  };
})();
