# 运营小程序：从派单到归档

## 1. 谁管什么

仓库 AGENTS.md 管边界；bot SOUL 管分工和提问方式，不给自己追加权限；MEMORY 只留带日期的已核实事实和入口，不记临时授权、未确认规则、口令或人员信息。例：“日期｜已合并治理规则｜PR、合并 SHA、手册路径”；真正合并后才记。任务卡管本次授权，Issue 或私有调度台账管状态。先引用具体章节，不把整份 PRD、日志或所有 Skill 发给每个 worker。

### 私有仓启动：先验证实际执行环境

1. 项目所有者指定 GitHub `OWNER/REPO`、可运行的本地/远程环境、可用身份和审批人，由有仓库权限的人完成凭据设置。本机个人试点可沿用现有 Git 凭据；若使用 HTTPS 且尚未配置，由本人在终端执行 `gh auth login --hostname github.com --git-protocol https --web`，需要让 Git 使用该凭据时执行 `gh auth setup-git --hostname github.com`。个人登录可能覆盖多个仓库，不是只限本项目的技术隔离；不要把管理员登录传给长期无人值守 worker。
2. **在实际运行的 worker 终端**分别执行 `gh repo view OWNER/REPO --json nameWithOwner,visibility,viewerPermission` 和 `git ls-remote https://github.com/OWNER/REPO.git HEAD`。前者验 API 身份、目标与可见性，后者验 Git 读取。两者通过后，本人或已授权 worker 使用 `gh repo clone OWNER/REPO`，Orca 再从此仓创建独立工作树。远程 runner 或另一个系统账户要单独核对，不假设继承本地登录。组织仓访问失败交管理员查成员权限、App/PAT 审批、组织 SSO 和网络，不切换到权限更大的账号试错。
3. 长期无人值守用只安装到指定仓库的 GitHub App，由可信运行端短期发放安装令牌。只读核查给 Contents: read，需要看 PR/CI 再开 Pull requests、Checks、Actions 等相应用途的读取权限；获授权交付才给 Contents 和 Pull requests 写权限。不授仓库管理、部署密钥或规则绕过权限；升级工作流文件另行审批所需的 Workflows 权限。暂不能用 App 时，可评估有有效期、只勾目标仓库的 fine-grained PAT，并遵守组织审批。令牌只从受管凭据存储进入实际进程，不进聊天、远端 URL、SOUL、日志或仓库。
4. Actions 在本仓运行本文件所述检查时用自己的 `GITHUB_TOKEN` 和 `contents: read`；无需继承 agent 的 GitHub 凭据。写权限不靠读探测推断；用首张获授权的试点卡验证只推指定短分支并开 PR。私有仓启用必需检查前确认 GitHub 套餐支持该分支保护。

## 2. 开工与三次判停

1. 主 bot 分配固定 ID（如 OPS-42），同一问题跨会话沿用原 ID；一张卡只有一个写入人。先在工作树执行 `git remote get-url origin`、`git fetch origin`、`git status -sb`、`git rev-parse HEAD origin/main`。失败就停；不在脏目录 pull/stash/reset。干净的新任务从核准的 origin/main 建独立工作树和短分支，如 `task/OPS-42-docs`。现有 worker 不因治理安装而被强制更新。
2. 一次尝试 = 一个假设 + 一次执行 + 一个可核验结果；聊天、读文件、等审批不单独计数。主 bot 在派尝试前执行 `python scripts/task_gate.py OPS-42 start`；拒绝则不派发。结束时选 `fail` 或 `pass`；缺权限、遇生产或数据风险立刻 `block`。用 `status` 查。LOCAL_PASS 仅表示本地通过。
3. 第三次 fail 返回非零及 BLOCKED；不再重试、派新 worker、另起 ID 绕过。主 bot 停止派发；若 worker 仍在运行，向该 dispatch 发送中断，核对回执，不以发出中断等同已停。记录三次证据、未提交成果、下一步方案，由人决定是否开新的关联任务。不允许 hook 为它续跑。
4. 计数器存在该克隆共用的 Git 元数据目录；是调度前检查，不是 Orca 后台守护程序。主 bot 是唯一记账人。换电脑或独立 clone 时，先读私有任务台账，信息不全就停；不要在新库中从零再试。进程中断时若状态为 RUNNING，恢复原尝试或登记失败，不另算一次 start。

## 3. 从本地通过到远端

以下命令按步运行，任何失败立即停止。示例文件名必须替换为卡上获授权的具体路径；绝不照抄批准外的文件。未获公开授权的任务在汇报本地结果时结束。

1. 比对当前分支、远端仓库、基线、允许文件；分支不符、已有他人暂存、未跟踪文件归属不明或卡上许可不明就停。公开仓发布前人工核对源码、配置、PR 描述、日志是否含内部资料。内部联系方式、个人信息、上传密钥、配置原件等不推；CI 发生在上传后，不是防止首次泄露的办法。
2. 运行卡上的业务验证，再运行 `python -X utf8 scripts/verify_ai_context.py`、`python scripts/check_workflow_controls.py`。精确 `git add -- <允许路径1> <允许路径2>`；复核 `git diff --cached --name-status`、`git diff --cached --check` 和实际暂存内容；文件集合不符就停。
3. 在已获“公开推任务分支并开 PR”授权时，worker 不必再等一次确认：`git commit -m "docs(OPS-42): 说明变更与验证"` → `git push -u origin task/OPS-42-docs` → `gh pr create --base main --head task/OPS-42-docs`。不要直推 main 或 force push。重试前查已有远端分支/PR；分支不属于此任务或 SHA 不匹配则停止。用 `git ls-remote origin refs/heads/task/OPS-42-docs` 对 `git rev-parse HEAD`。
4. PR 描述包含任务 ID、需求依据、验证证据及回退方法。文档门禁叫 `project-checks`，不是小程序功能测试；首次推应用代码前另接可复现构建/测试作为必需检查。生产 CD 默认关闭，不把 CI 绿灯、预览和实际发布混为一谈。

## 4. Hook、CI 和 main 保护

- 保留 Orca 安装的 Stop / SubagentStop 转发桥，不改全局 hook。停止仅唤醒检查，不自动 stage、push、删目录或判完成。只有匹配任务 ID、授权、当前阶段和 SHA 的回执才进入下一步；相同 PR + SHA + 事件重复送达不重复执行。
- 有真实 PR 后，在本机注册一次等待（替换 PR 号和 bot 名）：
  `orca automations watch-pr 'OOOHGOD/ops-miniprogram#123' --bot '物业运营小程序项目' --for 2h --prompt '只核对当前 head SHA、project-checks 实际 success 和 merged 状态；未合并不清理，不发布；回报链接。'`
  该等待是一次性的，评论、超时也可能唤醒；收到事件先查 PR，仍需等待才重新注册一次。收到 ci_passed 时只记录验收候选，不把 skipped/neutral 当成功。
- 主 bot 运行 `gh pr view 123 --json headRefOid,state,mergedAt,mergeCommit,statusCheckRollup,url`。确认最新 SHA、预期 workflow、必需 job 实际 SUCCESS；更新分支后旧结果失效。没有 CI 或没有 check 均为未验证。
- 首次治理 PR 先实际跑绿；管理员再进 Settings → Rules → Rulesets，建 active branch ruleset 命中默认 main：要求 PR、要求分支最新且 project-checks 通过、禁止强推和删除；选择对应 GitHub Actions 来源，检查管理员绕过名单。单人仓暂不强制另一个人批准；有第二位维护者再加独立审核。验收：读回 main 的有效规则，并用后续试点 PR 验证，**不用破坏性的强推来测试**。
- 里程碑仅在明确授权后，由主 bot 对已验收的合并 SHA 执行 `git tag -a vX.Y.Z <merge-sha> -m "验收说明与 PR 号"`，再单独推该 tag，不用 `--tags`。已发布 tag 不重写。回退走关联 PR 的 revert，不重置共享 main。生产发布另走批准、环境和回滚清单；没有发布授权就停在已合并。

## 5. 命名、归档与清理

- 新正式记录存 `docs/records/<类型>-<任务ID>-<主题>-YYYY-MM-DD.md`；类型 PRD / ADR / SPEC / TEST / HANDOFF / RELEASE。例如 `ADR-OPS-42-巡检时限-2026-12-31.md`。主题简短，不用空格、“最终版2”或员工姓名。文件内写状态、负责人角色、生效依据、替代关系；同一份持续维护文档在原路径更新，版本由 Git 管。规范/索引/模板文件固定名，现存 PRD、镜像及脚本依赖不批量改名。
- 替代正式文档时，**同一 PR** 增加新入口、在旧入口标 `DEPRECATED → 新路径`，修订索引；需求/交付基线变化按 AGENTS.md 更新 `ai-context/06_CHANGELOG.md` 等文件。旧文不能只移进被忽略的 `_archive/`；可恢复的权威版本在已合并 Git 历史。敏感且不宜入 Git 的资料走受控备份，记录不含敏感内容的引用。
- 收到 merged 事件后再查目标 main、merge SHA、可恢复的正式产物和清理清单。只有属于本任务、可再生成、路径经过核对且不含人工改动的临时文件才可按清单清理。不清理其他工作树，不自动删工作树/分支，不用 `git clean -fdx`；无法判断就保留。无需为了防上下文污染而删除聊天或原始证据，默认读取入口排除旧稿即可。
