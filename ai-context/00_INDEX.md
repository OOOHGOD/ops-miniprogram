# 00_INDEX.md · AI 资料包全量索引

> STATUS 说明：`ACTIVE` = 现行依据 ｜ `EVIDENCE` = 原始依据（只读查证）｜ `DERIVED` = 由 ACTIVE 派生的导航/摘要 ｜ `DEPRECATED` = 历史，仅供追溯，**禁止作为现行需求**。
> 所有相对路径以仓库根目录为基准。最后整理：2026-12-30。当前 V0.5 与旧 V0.4 分开阅读。2026-12-16 V0.5 补充：主管可在小程序后台配置流程；AI 只生成岗位级默认草稿，须经业务负责人确认后启用。

## 入口层（仓库根）

| 文件 | STATUS | 用途 | 何时读 |
|---|---|---|---|
| `llms.txt` | DERIVED | 标准 AI 入口：文件地图 + 阅读顺序 + 废弃清单 | 任何 AI 首次接入，**第一份** |
| `AGENTS.md` | DERIVED | 硬约定：真相源、禁写死规则、编号体系、安全红线 | 写代码 / 改 PRD 前必读 |
| `README.md` | DERIVED | 项目总览（人 + AI 双读） | 快速了解项目 |
| `PRD_物业小程序一期_V0.5_业务确认整理稿_2026-12-10.md` | **ACTIVE** | 当前一期业务范围、流程、主管填写表与试点规则；非冻结稿 | **先读这个** |
| `archive/AI_CONTEXT.md` | DEPRECATED | V0.4 历史单文件版（2026-12-30 归档） | 仅追溯旧设计 |
| `archive/PRD_物业小程序一期_V0.3_2026-11-24.md` | DEPRECATED | V0.4 历史技术稿镜像（与旧 `02_PRD.md` 字节一致；2026-12-30 归档） | 仅追溯旧设计 |

> **2026-12-30 归档说明**：根目录的 `PRD_物业小程序一期_V0.3_2026-11-24.md`（V0.4 历史稿镜像）与 `AI_CONTEXT.md`（V0.4 单文件摘要）已移入 `archive/`，原文未改；`ai-context/02_PRD.md` 仍为 V0.4 历史技术稿正本。`archive/` 不在禁止引用之列，但两者状态均为 DEPRECATED，仅作历史追溯。

## 核心层（`ai-context/`）

| 文件 | STATUS | 用途 | 何时读 |
|---|---|---|---|
| `01_SUMMARY.md` | DEPRECATED | V0.4 浓缩版，顶部附 V0.5 勘误 | 查旧设计时 |
| `02_PRD.md` | DEPRECATED | V0.4 历史技术稿，93 FR / 51 P0 验收点尚未按新决策迁移 | 仅作技术候选与依据追溯 |
| `03_DECISIONS.md` | DERIVED | V0.4 决策史，顶部补 V0.5 决策 | 比较新旧口径 |
| `04_OPEN_QUESTIONS.md` | DERIVED | V0.4 待确认史，顶部补 V0.5 待办 | 当前问题以 V0.5 第 6、15 节为准 |
| `05_GLOSSARY.md` | DERIVED | 编号体系 + 术语消歧 + 角色 + 枚举 | 遇到 `L-/AC-/FR-` 等编号或术语歧义 |
| `06_CHANGELOG.md` | DERIVED | V0.2 → V0.4 版本链、在线/本地版本差 | 追溯某结论是哪一版引入的 |
| `07_EVIDENCE_MAP.md` | DERIVED | 依据台账导览：每条结论去哪查证 | 需要「有依据来源」的证明链 |
| `08_DELIVERY_CONTRACT.md` | DEPRECATED | **V0.4 历史交付契约**，未迁移 | 仅作新验收契约的候选参考 |

## 结构化数据（`ai-context/data/`）

| 文件 | STATUS | 内容 | 程序消费方式 |
|---|---|---|---|
| `requirements.json` | EVIDENCE | V0.4 调研项、标准与已答的历史快照 | 按 `id` 查证，不能替代 V0.5 |
| `fr_index.json` | DEPRECATED | V0.4 FR-01~93 历史索引 | 逐条复核后才可迁移 |
| `open_questions.json` | DEPRECATED | V0.4 `U1`~`U13` 的历史 OPEN 状态 | 不可按旧默认值直接编码 |
| `versions.json` | DERIVED | 当前 V0.5 入口 + 旧版版本链 | 判断当前应引用哪一版 |

## 依据台账（`ai-context/evidence/`）

| 文件 | STATUS | 来源 | 用途 |
|---|---|---|---|
| `01_待调研清单_v37.md` | EVIDENCE | 资料库《待调研清单》v37 全量提取 | 所有 `L-` 条目原文 |
| `02_会议纪要依据.md` | EVIDENCE | 8 份纪要，26 条 `MM-` 交叉印证 + 63 条 `MI-` 依据 | 会议结论与冲突查证 |
| `03_规范文档依据.md` | EVIDENCE | 14 份 xlsx/docx/doc 解析 + 字段启示 | 表单字段、排班、考核口径 |
| `04_既有需求基线.md` | EVIDENCE | V0.1 章节反推、设计盲区摘录、项目约束 | `BP-` 基线出处 |
| `05_遗漏分析.md` | EVIDENCE | 38 条 `AG-` 遗漏、12 条 `AC-` 矛盾、24 条未闭环 | 遗漏审计逐条论证 |
| `06_标准规范对照表.md` | EVIDENCE | 一手消防原件 + GB 国标逐行对照（v2） | 16 行标准、双阈值、N-1~N-8 |
| `07_P0建模.md` | EVIDENCE | 状态机 / 数值判定 / 16 动作 RACI 完整建模 | §4 三块 P0 的推导过程 |
| `08_backlog模块标准流程.md` | EVIDENCE | 物品放行 / 日常任务 / 会议预约 / 投诉建议 4 流程 | backlog 模块细节 |
| `09_巡查分类与大型设施台账.md` | EVIDENCE | `U-D7` 二维模型 + `S-17` 三份设备清单实读 | `patrol_type`、消防四子域、G1~G9 |
| `10_应急预案及处置流程.md` | EVIDENCE | `应急预案及处置流程_重做版_v1.docx` 纯文本转写 | 第五节（高空坠物）补齐内容 |
| `11_交付说明_V0.2_历史.md` | **DEPRECATED** | V0.2 交付说明 | **仅供追溯版本史，不作现行结论** |

## 禁止引用

- `_archive/`（本地归档，不入库）：10 月采购立项旧资料、V0.2 回填稿、PRD 草稿、在线导出与读回快照。
- `ai-context/evidence/11_交付说明_V0.2_历史.md`：状态 DEPRECATED。
- 在线旧版及本仓库 V0.4 技术稿：冲突时以 V0.5 当前业务确认稿为准。
- `.workbuddy/memory/`、`_ref/`：前者含凭据记录，后者是第三方源码，均不入库也不可引用。
