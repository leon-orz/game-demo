# AGENTS.md —— 本仓库的 Agent 约定

本文件是 DSH 在本仓库会话中加载的项目级约定。它只写两件事：**你该怎么做**，以及**什么会咬人**——后者包括第二节的环境实测事实，与第四节这个项目特有的坑。

约定分三级，冲突时按序裁决：

1. **用户当轮指令** —— 最高，可覆盖本文件任何条款；
2. **本文件** —— 用户未表态时的默认值；
3. **系统默认行为** —— 本文件未覆盖时按此执行，并在当轮答复中注明该缺口。

## 一、必须遵守

1. **语言**：对话、代码注释、文档、提交信息一律简体中文；标识符与外部协议字段保持英文原拼写。
2. **不臆造**：本项目技术栈已定（见第二节），不擅自更换 Electron / Flash 版本、不引入打包器或 npm 依赖；
   要加依赖先给方案再动手。
3. **先判改动面再动手**：改动前确认属于 `app/`（运行时源码）、`scripts/`（构建）、`tools/`（会被拷进
   分发包的批处理）、`docs/` 还是根目录文档。注意 `README.md` / `ROADMAP.md` 会被 `build.ps1` 拷成
   `dist/README.txt` / `ROADMAP.txt`，改它们等于改分发内容。
4. **改动要小而聚焦**：先读再改；不引入与任务无关的依赖、配置或重构；不顺手重排无关内容。
5. **破坏性操作先请示**：删除、覆盖、移动文件，批量改名，安装依赖，改写配置，重写关键文件，
   以及**任何涉及工作区之外的改动**——先说清影响范围与回退方式，得到用户当轮明确同意再执行。
   未回复即不推进；「通常都这么干」「自动模式」「之前同意过」一律不算授权，一次授权只覆盖那一次。
   **特别地：跑 `scripts/build.ps1` 会整个删掉 `dist/`（354MB）再重建，属破坏性操作。**
6. **不确定就停下来问**：给出判断依据 + 2~3 个候选 + 推荐；不空手提问，也不猜着开工。
7. **默认只做只读分析，不主动运行**构建、自检、探测（`--selftest` / `--probe`）。
   结论要说明依据哪些文件或事实；**未实际运行的必须标注「未验证」**，不得用「应该没问题」充数。
8. **任务清单要么收尾要么交底**：给最终答复前，清单里不得有「默默挂着不动」的项。
   真做完的标 `completed`；**没做的、失败或半途而废的，不得静默删除或伪装成成功**——
   须在答复里明确写出「哪几项没做/没做完、原因是什么，是丢弃还是留到下一轮」。
   信息落在答复里，清单只作进度指示。
9. **每轮开头标明身份与能力来源**：回复以 `我是 <身份>｜用到：<能力>` 开头，**压缩为一行、不展开**。
   身份：会话根代理写 `lead`，子代理写被分配的名字。能力按 ①工具 ②skill ③MCP ④其他 四类列，
   某类没有就写「无」，**不凑数、不为填空而罗列**。「其他」须涵盖工具/skill/MCP 之外的注入：
   指令文件（`AGENTS.md` / `CLAUDE.md` 及其 `.local` 变体、全局链与项目链）、隐含上下文
   （时间、工作目录、harness 环境、会话引用、子代理目录）、模型路由与推理档位。
   **单轮闲聊或纯澄清可省略**；涉及文件改动、技术判断或方案选择时必须写。
   **坦白边界**：指令注入与隐含上下文两类无法完整枚举（看不到系统提示全文），
   只报能确证的，报不全时标注「未完全枚举」，**不得编造**。

## 二、环境与工具（实测事实）

| 项 | 值 |
| --- | --- |
| 工作区 | `C:\Zone\1code\game-demo`（本仓库根） |
| 远程 | `git@github.com:leon-orz/game-demo.git`，主分支 **`master`**（不是 `main`），SSH 免密已配好 |
| 终端 | PowerShell **7.7.0（pwsh）**，`FullLanguage`；每次调用是独立进程，**不保留 `cd` 状态** |
| 找文件 / 搜内容 / 读文件 | 用 `glob` / `grep` / `read` 工具；本机 `PATH` **无 `rg`**，`bash` 也不在 `PATH` |
| 管道 | 管道与变量捕获外部程序输出**可正常使用**（本机沙箱不拦 `\\.\pipe\`，与受限环境不同） |
| 行尾状态 | 文本 `i/lf w/lf`；`*.bat` / `*.ps1` 为 `i/lf w/crlf`（由 `.gitattributes` 固定）。见异常先查该文件 |
| 中文路径 | git 输出里的 `\344\270\255` 式八进制转义是正常现象，**不代表文件名损坏**；本仓库已设 `core.quotepath=false` |
| 技术栈 | Electron **11.5.0**（win32-x64）+ Pepper Flash **34.0.0.376**（clean-flash-builds v1.54 中文补丁版）；纯 CommonJS，**无打包器、无 npm 依赖、无 lint、无测试、无 CI** |
| 构建 | `powershell -ExecutionPolicy Bypass -File scripts\build.ps1`（`-Force` 重下依赖，`-Lean` 去掉软件渲染兜底省约 8MB）<br>前置：Windows 10/11 x64、7-Zip（本机 26.05，路径**硬编码** `C:\Program Files\7-Zip\7z.exe`，不在 PATH 里找）、能联网（首次下载约 103MB）。**不依赖 Node.js**，下载走 `Invoke-WebRequest` |
| 自检 | `dist\GameCase.exe --selftest` → 写 `dist\selftest.json`；`dist\GameCase.exe --probe` → 开游戏页并截图 `dist\probe.png`。**都要求先有 `dist/`** |
| 不入库 | `build/`(74.5MB) `dist/`(354MB) `vendor/`(29MB) `app/flash/*.dll`(16MB)，合计约 473MB；仓库只存 21 个文件、约 78KB 源码 |

## 三、交付与提交（分工）

**git 写操作允许由 Agent 在用户当轮要求或认可的范围内执行**（本仓库的建仓、首次推送、后续两次调整
均为这种模式）。`status` / `log` / `diff` / `ls-files` / `ls-remote` 等只读查询随时可做，不受限制。

**禁止**改写已推送的历史：`--amend`、`reset --hard` 后强推、`push --force`、删除远程分支。需要这些时
先停下来请示。

提交前按当前 `git status` 的真实状态决定是否 `add`，**显式列出路径，不用 `git add -A`**（本仓库有
473MB 被忽略的产物，`-A` 一旦漏配忽略规则代价很大），并附规范提交信息：

- 标题：`类型: 中文简述`，类型取 `feat` `fix` `docs` `chore` `refactor` `test` `ci` `build`
  `perf` `style` `revert`；中文书写，不加句号。
- 正文：中文分条写**改了什么、为什么**；**一律简短干练**，能一条说清就不写两条，不复述 diff。
- 形式：单行 `git commit -m "标题" -m "正文"`，正文内换行用 PowerShell 的 `` `n ``；
  避免多行 here-string（收尾符须顶格，粘贴易出错）。

## 四、这个项目特有的坑

1. **`dist/data` 里是真实的游戏登录态**：`dist/data/Cookies`、`dist/data/Pepper Data/Shockwave Flash/
   WritableRoot/#SharedObjects/…/*.sol`、`dist/data/Local Storage/leveldb/`。**绝不能**
   `git add -f dist` 或 `git add -f dist/data`——那等于把 QQ 账号会话推到公开仓库。
2. **`build.ps1` 重建时会把 `dist/data` 挪到 `build/data-backup` 再挪回**，所以构建不丢登录态；
   但 `dist/` 里其它手工改动会被清空，别在 `dist/` 里藏东西。
3. **`app/flash/` 在仓库里是空目录**：git 不跟踪空目录，`pepflashplayer64_34_0_0_376.dll` 由构建从
   `vendor/ChineseFlash-Patched-Win-34.0.0.376.7z` 解出。新 clone 后该目录不存在是正常的，
   `build.ps1` 会自己 `New-Item -Force`。
4. **`git archive | tar -x` 会在中文文件名上失败**（实测报 `Invalid empty pathname`）。
   要验证 clone 完整性请用 `git clone` 到临时目录，别用 tar。
5. **启动参数不可随意删**：`--no-sandbox` 是补丁版 Flash 能加载的前提；`--in-process-gpu` 是因为
   本机独立 GPU 进程会崩（`0xC0000005`）。完整原因表在 README「为什么这样配启动参数」，改之前先读。
6. **运行时产物写在 exe 同目录**（`config.APP_DIR = path.dirname(process.execPath)`）：
   `gpu.json`、`diagnostics.json`、`electron.log`、`selftest.json`、`probe.png`。
   正常落在 `dist/`，`.gitignore` 已兜底。
7. **依赖下载地址钉死版本**：Electron 走 npmmirror 镜像的 `11.5.0`，Flash 走 `clean-flash-builds` 的
   `v1.54` tag。升版本要同步改 `scripts/build.ps1` 的 URL 与 `app/lib/config.js` 的 `FLASH_VERSION`、
   `FLASH_PATH`（两处必须一致，否则插件加载失败）。
8. **`dist/` 不能放在 `Program Files`**：程序要往同目录的 `data/` 写缓存与 cookie。
9. **`vendor/reference/HYRZ_latest.exe` 是全项目唯一「丢了就真丢了」的文件**：没有任何脚本能重新下载它。
   它按约定不入库，别为了「备份」把它塞进 git（第三方二进制、658KB、会让仓库永久变大）。
