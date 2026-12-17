# 氪金历史 JSON 导入导出说明

本文档说明氪金历史的单模块 JSON 格式。打开 [`index.html#spending`](../index.html#spending)，用**下载模块模板**获取 `spending-history.schema-v1.template.json`，用**导出当前模块**保存 `spending-history.YYMMDD.json`。早期文件可省略 `dataType` 和 `fixedUpdateTimes`，结构要求见下文。

## 备份与恢复范围

在任意页签点击**上传 JSON**并选择 `spending-history` 单模块文件，只替换氪金历史的数据和未导出状态，导入后显示氪金历史页签。若选的是 `genshin-log` v1 完整存档，通过校验并确认后将替换三个模块。完整示例和跨环境恢复步骤见 [存档与迁移](../README.md#存档与迁移)。

如果新入口无法迁移旧缓存，在原浏览器配置和原文件位置打开 [`index-spending.html?legacy-backup`](../index-spending.html?legacy-backup)，下载 `spending-history.legacy.YYMMDD.json`，然后在可写的环境上传此文件。遇到缓存损坏或写入失败时，先按页面提示备份可读取的数据。

## 完整结构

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

导入时，JSON 根节点必须是对象，`schemaVersion` 必须等于 `1`，并包含对象类型的 `fixedCounts` 以及数组类型的 `otherItems`、`incentiveItems`。新导出的 JSON 使用 `dataType: "spending-history"` 标识文件归属；旧文件省略该字段时，会根据这些必需结构识别。`fixedUpdateTimes` 仍可省略以兼容旧文件，但提供时必须是对象。

## 固定项计数

`fixedCounts` 保存四种固定项目的购买次数：

| 字段 | 项目 | 固定单价 |
| --- | --- | ---: |
| `welkinMoon` | 空月祝福 | 30 元 |
| `gnosticHymn` | 珍珠纪行 | 68 元 |
| `gnosticChorus` | 珍珠之歌 | 128 元 |
| `firstTopUp` | 首充 | 1308 元 |

所有计数都应为大于或等于 0 的整数。

`fixedUpdateTimes` 以同样的四个字段保存各固定项的最后更新时间。页面修改对应计数时会写入 ISO 时间；旧数据省略该字段时按 `null` 处理。

## 其他计数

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
- `primogems`：该项目的氪金所得，单位为原石，必须为大于或等于 0 的整数。旧数据省略该字段时按 0 处理。
- `updateTime`：最后更新时间，可省略。

## 激励计数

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

## 页面计算规则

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

## 本地暂存与备份

页面编辑后会把当前数据暂存在浏览器 `localStorage` 中。清除浏览器数据可能移除本地记录，可用**导出当前模块**或**导出全部**保存可迁移的 JSON。
