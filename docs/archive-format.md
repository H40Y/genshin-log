# 完整存档说明

在任意页签通过**导入存档**和**导出存档**使用 `genshin-log` v1 JSON。**下载完整模板**会下载 `genshin-log.schema-v1.template.json`，其中三个模块都是已加载的空模板。抽卡的外部数据通过专用入口审核和合并，合并后的记录也保存在完整存档中。[UIGF 导入说明](wish-uigf-import.md)

## 文件结构

根对象必须包含 `dataType: "genshin-log"`、数值 `schemaVersion: 1` 以及 `wish`、`precious`、`spending` 三个键。模块可以是 `null` 或下表指定的 JSON 对象。导入时，`null` 会将对应模块置为未加载。使用空模板可以保留该模块的已加载状态。

| 键 | 模块 `dataType` | 模块 `schemaVersion` |
| --- | --- | ---: |
| `wish` | `wish-history` | 4 |
| `precious` | `precious-resources` | 2 |
| `spending` | `spending-history` | 1 |

以下是一份完整的空存档。要写入记录，请用相应模块对象替换 `null`。

```json
{
  "dataType": "genshin-log",
  "schemaVersion": 1,
  "wish": null,
  "precious": null,
  "spending": null
}
```

以下各节的 JSON 示例描述模块内部对象，请放入完整存档的对应键。文件来源、导入时间和未导出状态属于浏览器缓存元数据。

## 抽卡记录 `wish`

### 顶层结构

```json
{
  "dataType": "wish-history",
  "schemaVersion": 4,
  "wishData": {
    "standard": {},
    "limitedCharacter": {},
    "limitedWeapon": {}
  }
}
```

导入时必须满足：

- JSON 根节点必须是对象。
- `dataType` 固定为 `wish-history`。
- `schemaVersion` 必须等于 `4`。
- `wishData` 必须是对象。
- `wishData.standard`、`wishData.limitedCharacter`、`wishData.limitedWeapon` 三个池子必须全部存在且为对象。

### 池子字段

三个池子使用相同的数据结构：

```json
{
  "totalPulls": 0,
  "fiveStarHistory": [],
  "fourStarPullIndices": {
    "character": [],
    "weapon": []
  }
}
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `totalPulls` | number | 当前池子的总抽数。页面会用它计算当前垫抽和 5 星出率。 |
| `fiveStarHistory` | array | 5 星记录列表。导入后会按 `pullIndex` 从小到大排序。 |
| `fourStarPullIndices.character` | number[] | 4 星角色出现的抽位列表。 |
| `fourStarPullIndices.weapon` | number[] | 4 星武器出现的抽位列表。 |

池子含义：

| 池子 key | 页面名称 | 对应 UIGF `gacha_type` |
| --- | --- | --- |
| `standard` | 常驻池 | `200` |
| `limitedCharacter` | 限定角色池 | `301` |
| `limitedWeapon` | 限定武器池 | `302` |

### 5 星记录字段

```json
{
  "id": "limitedCharacter-77-1",
  "pullIndex": 77,
  "time": "2025-08-11 08:14:37",
  "itemName": "示例角色",
  "itemType": "角色",
  "resultType": "up",
  "capturingRadiance": false,
  "pullVersion": {
    "label": "5.6",
    "group": "5.6.0"
  },
  "source": "manual"
}
```

字段说明：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 否 | 记录唯一标识。缺失时页面会按池子和抽位生成兜底值。 |
| `pullIndex` | number | 是 | 该 5 星在当前池子中的抽位，必须大于 0。 |
| `time` | string/null | 否 | 抽取时间。UIGF 导入校验会用已有 5 星的时间做匹配。 |
| `itemName` | string | 是 | 物品名称，缺失时归一化为“未命名”。 |
| `itemType` | string | 否 | 通常为 `角色` 或 `武器`。 |
| `resultType` | string | 否 | 限定池可用 `up`、`off-banner`、`unknown`；常驻池固定视为 `off-banner`。 |
| `capturingRadiance` | boolean/null | 否 | 仅限定角色池展示捕获明光标记。 |
| `pullVersion` | object/null | 否 | 限定池版本信息。常驻池编辑时不使用。 |
| `source` | string | 否 | 来源标记，常见值为 `manual` 或 `auto`。 |

`pullVersion` 字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `label` | string | 页面展示用版本标签，如 `5.6`、`月之一`。 |
| `group` | string/null | 排序和阶段判断用版本组，如 `5.6.0`、`5.6.5`。 |

角色总览会把常驻池记录的 `time` 映射到网页内置的版本日期：5.0 起能够确定版本上下半期的常驻记录，会使用对应的 `group` 与限定角色记录一起排序；早于 2024-08-28 或没有有效 `time` 的常驻记录，仍按常驻优先的兼容规则排列。

### 完整示例

```json
{
  "dataType": "wish-history",
  "schemaVersion": 4,
  "wishData": {
    "standard": {
      "totalPulls": 80,
      "fiveStarHistory": [
        {
          "id": "standard-80-1",
          "pullIndex": 80,
          "time": "2025-07-01 12:00:00",
          "itemName": "天空之刃",
          "itemType": "武器",
          "resultType": "off-banner",
          "capturingRadiance": null,
          "pullVersion": null,
          "source": "manual"
        }
      ],
      "fourStarPullIndices": {
        "character": [10, 30],
        "weapon": [20, 40]
      }
    },
    "limitedCharacter": {
      "totalPulls": 160,
      "fiveStarHistory": [
        {
          "id": "limitedCharacter-77-1",
          "pullIndex": 77,
          "time": "2025-08-11 08:14:37",
          "itemName": "示例常驻角色",
          "itemType": "角色",
          "resultType": "off-banner",
          "capturingRadiance": null,
          "pullVersion": {
            "label": "5.6",
            "group": "5.6.0"
          },
          "source": "manual"
        },
        {
          "id": "limitedCharacter-150-1",
          "pullIndex": 150,
          "time": "2025-08-20 20:00:00",
          "itemName": "示例限定角色",
          "itemType": "角色",
          "resultType": "up",
          "capturingRadiance": false,
          "pullVersion": {
            "label": "5.6",
            "group": "5.6.0"
          },
          "source": "manual"
        }
      ],
      "fourStarPullIndices": {
        "character": [9, 19],
        "weapon": [29, 39]
      }
    },
    "limitedWeapon": {
      "totalPulls": 70,
      "fiveStarHistory": [
        {
          "id": "limitedWeapon-65-1",
          "pullIndex": 65,
          "time": "2025-08-18 21:30:00",
          "itemName": "示例限定武器",
          "itemType": "武器",
          "resultType": "up",
          "capturingRadiance": null,
          "pullVersion": {
            "label": "5.6",
            "group": "5.6.0"
          },
          "source": "manual"
        }
      ],
      "fourStarPullIndices": {
        "character": [],
        "weapon": [10, 20, 30]
      }
    }
  }
}
```

### 导入归一化规则

页面导入 JSON 后会做以下归一化：

- `totalPulls` 会转换为数字，缺失时为 `0`。
- `fiveStarHistory` 非数组时按空数组处理。
- 5 星记录缺失 `id` 时会生成兜底 `id`。
- 5 星记录缺失 `itemName` 时显示为“未命名”。
- 5 星记录缺失 `itemType` 时默认为 `角色`。
- 5 星记录缺失 `resultType` 时，常驻池默认为 `off-banner`，其他池默认为 `unknown`。
- `fourStarPullIndices.character` 和 `fourStarPullIndices.weapon` 会转换为数字数组，并过滤非数字值。
- 5 星记录会按 `pullIndex` 升序排序。

### 注意事项

- 页面编辑只会更新浏览器中的当前数据，不会自动写回原 JSON 文件。
- `totalPulls` 应不小于该池子最大 5 星 `pullIndex`。页面内编辑 5 星记录时会自动抬高总抽数，但直接导入 JSON 时建议提前整理正确。
- `fourStarPullIndices` 只记录抽位和类型，不记录 4 星物品名称。若需要从 UIGF 补充 4 星索引，请参考 `wish-uigf-import.md`。

## 贵重资源 `precious`

### 顶层结构

```json
{
  "dataType": "precious-resources",
  "schemaVersion": 2,
  "materials": {
    "sanctifyingUnction": {},
    "sanctifyingEssence": {}
  }
}
```

版本名称、顺序和日期来自网页内置的 `assets/js/version-info.js`。收入和支出引用内置 `versionId`，例如 `5.6`。未知 ID 会导致校验失败。

导入时必须满足：

- JSON 根节点是对象。
- `dataType` 固定为 `precious-resources`。
- `schemaVersion` 固定为 `2`。
- `materials` 是对象，并包含对象类型的 `sanctifyingUnction` 和 `sanctifyingEssence`。

### 材料类型

| 材料 key | 页面名称 |
| --- | --- |
| `sanctifyingUnction` | 祝圣之霜 |
| `sanctifyingEssence` | 启圣之尘 |

两种材料使用相同结构：

```json
{
  "versionIncomeSources": [],
  "versionIncomeRecords": [],
  "otherIncomes": [],
  "expenses": [],
  "expenseSetOptions": []
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `versionIncomeSources` | array | 按版本录入的收入来源选项。 |
| `versionIncomeRecords` | array | 按版本记录数量的收入记录。 |
| `otherIncomes` | array | 非版本维度的一次性或周期性收入。 |
| `expenses` | array | 消耗记录。 |
| `expenseSetOptions` | string[] | 圣遗物套装候选项；导入时也会从支出记录补齐。 |

### 内置版本

版本从 5.0 的 2024-08-28 开始，每个版本持续 42 天；前 21 天为上半，后 21 天为下半。表中的日期均包含当天。

| versionId | 展示名 | 开始日期 | 上半结束 | 下半开始 | 结束日期 |
| --- | --- | --- | --- | --- | --- |
| `5.0` | 5.0 | 2024-08-28 | 2024-09-17 | 2024-09-18 | 2024-10-08 |
| `5.1` | 5.1 | 2024-10-09 | 2024-10-29 | 2024-10-30 | 2024-11-19 |
| `5.2` | 5.2 | 2024-11-20 | 2024-12-10 | 2024-12-11 | 2024-12-31 |
| `5.3` | 5.3 | 2025-01-01 | 2025-01-21 | 2025-01-22 | 2025-02-11 |
| `5.4` | 5.4 | 2025-02-12 | 2025-03-04 | 2025-03-05 | 2025-03-25 |
| `5.5` | 5.5 | 2025-03-26 | 2025-04-15 | 2025-04-16 | 2025-05-06 |
| `5.6` | 5.6 | 2025-05-07 | 2025-05-27 | 2025-05-28 | 2025-06-17 |
| `5.7` | 5.7 | 2025-06-18 | 2025-07-08 | 2025-07-09 | 2025-07-29 |
| `5.8` | 5.8 | 2025-07-30 | 2025-08-19 | 2025-08-20 | 2025-09-09 |
| `6.0` | 月之一 | 2025-09-10 | 2025-09-30 | 2025-10-01 | 2025-10-21 |
| `6.1` | 月之二 | 2025-10-22 | 2025-11-11 | 2025-11-12 | 2025-12-02 |
| `6.2` | 月之三 | 2025-12-03 | 2025-12-23 | 2025-12-24 | 2026-01-13 |
| `6.3` | 月之四 | 2026-01-14 | 2026-02-03 | 2026-02-04 | 2026-02-24 |
| `6.4` | 月之五 | 2026-02-25 | 2026-03-17 | 2026-03-18 | 2026-04-07 |
| `6.5` | 月之六 | 2026-04-08 | 2026-04-28 | 2026-04-29 | 2026-05-19 |
| `6.6` | 月之七 | 2026-05-20 | 2026-06-09 | 2026-06-10 | 2026-06-30 |
| `6.7` | 月之八 | 2026-07-01 | 2026-07-21 | 2026-07-22 | 2026-08-11 |
| `7.0` | 7.0 | 2026-08-12 | 2026-09-01 | 2026-09-02 | 2026-09-22 |
| `7.1` | 7.1 | 2026-09-23 | 2026-10-13 | 2026-10-14 | 2026-11-03 |
| `7.2` | 7.2 | 2026-11-04 | 2026-11-24 | 2026-11-25 | 2026-12-15 |
| `7.3` | 7.3 | 2026-12-16 | 2027-01-05 | 2027-01-06 | 2027-01-26 |
| `7.4` | 7.4 | 2027-01-27 | 2027-02-16 | 2027-02-17 | 2027-03-09 |
| `7.5` | 7.5 | 2027-03-10 | 2027-03-30 | 2027-03-31 | 2027-04-20 |
| `7.6` | 7.6 | 2027-04-21 | 2027-05-11 | 2027-05-12 | 2027-06-01 |
| `7.7` | 7.7 | 2027-06-02 | 2027-06-22 | 2027-06-23 | 2027-07-13 |
| `7.8` | 7.8 | 2027-07-14 | 2027-08-03 | 2027-08-04 | 2027-08-24 |

附件中的版本序列在月之八（`6.7`）后进入 `7.0`，因此内置表不包含 `6.8`。

### 版本收入来源

```json
{
  "key": "extraction",
  "label": "萃取"
}
```

内置默认来源：

| 材料 | 默认来源 |
| --- | --- |
| 祝圣之霜 | `extraction` 萃取、`bp` 纪行 |
| 启圣之尘 | `nether` 幽境、`bp` 纪行 |

导入时会合并默认来源和 JSON 中的自定义来源，并按 `key` 去重。

### 版本收入记录

```json
{
  "id": "income-extraction",
  "sourceKey": "extraction",
  "note": "版本周期来源",
  "updateTime": "2026-08-21T01:00:00.000Z",
  "entries": [
    {
      "versionId": "6.6",
      "amount": 2
    }
  ]
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 记录唯一标识。 |
| `sourceKey` | string | 收入来源 key；为空的记录会被过滤。 |
| `note` | string | 备注。 |
| `updateTime` | string/null | 更新时间。 |
| `entries` | array | 各版本数量列表。 |
| `entries[].versionId` | string | 内置版本 ID，例如 `5.6`、`6.6`、`7.0`。 |
| `entries[].amount` | number | 该版本收入数量。 |

### 其他收入记录

```json
{
  "id": "other-income-1",
  "source": "其他",
  "cycleLabel": "一次性获取",
  "amount": 1,
  "note": "补充说明",
  "updateTime": "2026-08-21T01:00:00.000Z"
}
```

祝圣之霜内置候选来源为剧诗、砺行修远、地区探索、庆典、其他；启圣之尘为砺行修远、地区探索、庆典、其他。

### 支出记录

```json
{
  "id": "expense-1",
  "versionId": "7.0",
  "amount": 2,
  "setName": "逐影猎人",
  "slot": "理之冠",
  "mainStat": "暴击",
  "note": "测试示例",
  "updateTime": "2026-08-21T01:00:00.000Z"
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 记录唯一标识。 |
| `versionId` | string | 内置版本 ID。 |
| `amount` | number | 消耗数量。 |
| `setName` | string | 圣遗物套装名称。 |
| `slot` | string | 生之花、死之羽、时之沙、空之杯或理之冠。 |
| `mainStat` | string | 对应部位的主属性。 |
| `note` | string | 备注。 |
| `updateTime` | string/null | 更新时间。 |

### 完整最小示例

```json
{
  "dataType": "precious-resources",
  "schemaVersion": 2,
  "materials": {
    "sanctifyingUnction": {
      "versionIncomeSources": [],
      "versionIncomeRecords": [],
      "otherIncomes": [],
      "expenses": [],
      "expenseSetOptions": []
    },
    "sanctifyingEssence": {
      "versionIncomeSources": [],
      "versionIncomeRecords": [],
      "otherIncomes": [],
      "expenses": [],
      "expenseSetOptions": []
    }
  }
}
```

### 注意事项

- 数量字段导入时会转换为数字。
- `expenseSetOptions` 会与支出记录中的 `setName` 合并、去重和排序。
- 页面内新增支出时会根据材料和部位自动计算消耗数量。
- 启圣之尘按支出版本顺序累计重塑进度，每 6 点完成一个阶段，18 点完成一轮。

## 氪金历史 `spending`

### 完整结构

```json
{
  "dataType": "spending-history",
  "schemaVersion": 1,
  "fixedCounts": {
    "welkinMoon": 0,
    "gnosticHymn": 0,
    "gnosticChorus": 0,
    "firstTopUp": 0
  },
  "fixedUpdateTimes": {
    "welkinMoon": null,
    "gnosticHymn": null,
    "gnosticChorus": null,
    "firstTopUp": null
  },
  "otherItems": [],
  "incentiveItems": []
}
```

模块必须包含 `dataType: "spending-history"`、`schemaVersion: 1`、对象类型的 `fixedCounts` 以及数组类型的 `otherItems` 和 `incentiveItems`。`fixedUpdateTimes` 可省略，提供时必须是对象。

### 固定项计数

`fixedCounts` 保存四种固定项目的购买次数：

| 字段 | 项目 | 固定单价 |
| --- | --- | ---: |
| `welkinMoon` | 空月祝福 | 30 元 |
| `gnosticHymn` | 珍珠纪行 | 68 元 |
| `gnosticChorus` | 珍珠之歌 | 128 元 |
| `firstTopUp` | 首充 | 1308 元 |

所有计数都应为大于或等于 0 的整数。

`fixedUpdateTimes` 以同样的四个字段保存各固定项的最后更新时间。页面修改对应计数时会写入 ISO 时间；省略该字段时按 `null` 处理。

### 其他计数

`otherItems` 中的每条记录结构如下：

```json
{
  "id": "spending-other-唯一标识",
  "name": "创世结晶补充",
  "amount": 198,
  "primogems": 1980,
  "updateTime": "2026-08-12T00:00:00.000Z"
}
```

- `id`：记录唯一标识。手写 JSON 时可以省略，导入时会自动补齐。
- `name`：项目名称，不能为空。
- `amount`：金额，可以填写负数记录相对于固定单价的优惠。
- `primogems`：该项目的氪金所得，单位为原石，必须为大于或等于 0 的整数。省略该字段时按 0 处理。
- `updateTime`：最后更新时间，可省略。

### 激励计数

`incentiveItems` 中的每条记录结构如下：

```json
{
  "id": "spending-incentive-唯一标识",
  "name": "平台活动返利",
  "primogems": 3280,
  "cost": 100,
  "updateTime": "2026-08-12T00:00:00.000Z"
}
```

- `id`：记录唯一标识。手写 JSON 时可以省略，导入时会自动补齐。
- `name`：项目名称，不能为空。
- `primogems`：激励值，单位为原石，必须为大于或等于 0 的整数。
- `cost`：获得该激励产生的成本，可以填写负数表示现金激励。
- `updateTime`：最后更新时间，可省略。

### 页面计算规则

总氪金金额：

```text
固定项金额 + 其他计数金额
```

其他计数的负金额会减少总氪金金额。激励成本不计入总氪金金额。

额外盈亏：

```text
(氪金所得 + 激励值) / 20 - 其他计数金额 - 激励成本
```

原石参考值：

```text
额外盈亏 × 20
```
