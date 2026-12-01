# 火影忍者OL 自建客户端方案（讨论稿 v0.9）

> 目标：做一个干净、无捆绑、自用的 Windows 客户端。官方微端只作参考与兜底。
> 项目已改名「游戏匣」，代码在本目录的上一级（`gamecase/`，原 `hyrz-client/`）；本文是方案记录，实现与用法以 `../README.md`、`../ROADMAP.md` 为准。

## 1. 结论

1. 上次说的 200–400MB 是**解压后占用**，不是下载体积；下载通常在 75–150MB。
2. 如果嫌大，有一条体积小一个数量级的路：**IE(mshtml) + Flash ActiveX 壳**，约 **25–40MB**——这正是官方微端的做法（解包已证实）。
3. 大体积那条（Chromium 87 / Electron 11）胜在稳、少踩坑；小体积那条胜在体积，但要接受 IE 引擎这个老底座。
4. 两条路都能先用「零代码」验证，再决定写哪个壳。
5. **不装 Flash 也能做**：广告来自重橙的 Flash 中心/Helper 服务，不是 Flash DLL 本身；我们只从可验证的干净包里解出 DLL 放进 app 目录，不运行安装器、不注册服务。
6. Flash 来源已确定：clean-flash-builds 的补丁版（34.0.0.376），只取 DLL、不安装。
7. 形态选定：**Electron 11.5.0（Chromium 87）绿色版**——zip 解压即用，不做安装包。

## 2. 体积实测与估算

| 项目 | 实测/估算 | 说明 |
| --- | --- | --- |
| Electron 11.5.0 win32-x64 压缩包 | **74.5MB（实测）** | 解压后约 200MB；打包成安装器约 80–100MB |
| Chromium 87 官方快照压缩包 | 约 120–150MB（估） | 解压后 350MB 上下 |
| Flash PPAPI x64（clean-flash-builds） | **15.3MB（实测）** | `pepflashplayer64_34_0_0_376.dll`，已解出 |
| Flash ActiveX x86（clean-flash-builds） | **11.3MB（实测）** | `Flash32_34_0_0_376.ocx`，已解出 |
| 本机 mshtml.dll（IE 引擎） | **22.9MB（实测，11.00.26100.9949）** | Win11 24H2 仍在，小体积路线的前提 |
| miniblink 最新版（2025-12-12） | **61.7MB（实测，7z）** | 核心很新，Flash 支持存疑，不建议 |
| Flash中心安装器 / Flash游戏浏览器安装器 | 6.4MB / 3.8MB（实测） | 只是安装器，运行时会再下 Flash/内核 |

## 3. 两条主路线

| | A 大而稳（Chromium/Electron） | B 小而旧（IE + Flash ActiveX） |
| --- | --- | --- |
| 内核 | Chromium 87（最后支持 PPAPI Flash） | 系统 IE 引擎 mshtml.dll |
| Flash | PPAPI 34，放在 app 目录 | ActiveX 34，随 app 目录 + 按用户注册 |
| 下载体积 | 约 90MB（Electron 74.5MB + Flash 15.3MB） | 约 15–20MB（本体 2–5MB + Flash AX 11.3MB） |
| 装好后 | 约 200–250MB | 约 20–30MB |
| 登录风险 | 低（Chromium 87 与 QQ 登录时代接近） | 中（IE11 引擎能否走通 QQ 登录需实测） |
| 其他风险 | 旧内核漏洞；体积大 | IE 引擎已弃用、长期维护性差；Flash AX 注册方式 |
| 工作量 | E1 半天–1 天 / E2 2–4 天 | B1 1–2 天 |
| 和官方微端的关系 | 用现代内核替代 IE | **和官方微端同款架构**（解包已证实用 mshtml + flash.ocx） |

补充两条：

- D 极简：只做启动器 + 依赖系统已装的 Flash，本体 2–5MB；代价是系统里要装一次 Flash。
- C miniblink：最新版 61.7MB、核心很新、Flash 支持存疑，**不推荐**。
- Ruffle / Flash Projector：入口页用 `wmode="direct"`（Stage3D），基本没戏。

## 4. 官方微端实现分析（只读解包，未运行、未安装）

| 项 | 结果 |
| --- | --- |
| 安装器 | NSIS，腾讯签名，658,304 B，v1.2.4.1，SHA-256 `D93FDA23…1819AC`，`asInvoker` 免管理员 |
| 官网同一性 | 官网链接重新下载，SHA-256 与手上文件完全一致；链接至今有效 |
| 落点 | `%APPDATA%\Tencent\QQMicroGameBoxMini\` |
| 释放 | `QQMGameBoxUpdater.exe`（1,118,704 B，2020-01-17，产品名「QQ游戏大厅微端」）+ 皮肤 + 游戏图标 |
| 下载/升级 | `dl.3366.com`、`dldir3.qq.com`、`nseed.minigame.qq.com/QQGameMultipleAppUpgrade` |
| 遥测 | `trace-report.tgp.qq.com`、`apps.wusp.qq.com` |
| Flash | 读 `SOFTWARE\Macromedia\FlashPlayer` / `FlashPlayerActiveX` / `FlashPlayerPepper`；字符串含 `flash.ocx`、`pepflashplayer.dll`、`FlashPath` |
| 引擎 | 字符串含 `mshtml.dll` → IE 控件 + 系统 Flash |
| 唤起方式 | 网页里 `$WEIDUAN.openWeiduan("qqpet://…")` |

结论：官方微端 = 下载器 + Flash 准备 + **IE 壳** + 遥测。路线 B 就是把其中的「下载器 + 遥测」砍掉。

## 5. 游戏入口分析（线上实测）

| 项 | 结果 |
| --- | --- |
| 入口页 | `https://game.huoying.qq.com/main.html` |
| 登录 | cookie `skey` / `p_skey`；`getUin()` 读 `p_uin` |
| 取服 | `https://game.huoying.qq.com/fcgi-bin/query_svr_info.fcgi?svr_id=<zone_id>` → `[ip, port, host, versionFileName]` |
| 入口 SWF | `https://game.huoying.qq.com/<version>/entry.swf?zone_id=…&host=…&port=…` |
| Flash 要求 | 最低 11.4；`wmode="direct"`（Stage3D）、`allowScriptAccess="always"` |
| 资源域 | `res.huoying.com`；页面 `document.domain="qq.com"` |
| 微端接口 | `qqpet://`、`window.external.SetAutoLaunch()` 都在 try/catch，缺失不影响 |

## 6. 验证顺序（不安装、不运行安装器）

- **验证 A（首选）**：便携 Chromium 87 + clean PPAPI 64 位 DLL，打开 `https://huoying.qq.com/server/website/`，登录、选服、进游戏。能进 → 做 E1/E2 壳。
- **验证 B（如果必须小体积）**：clean ActiveX 32 位 DLL 按用户注册 + Edge IE 模式（或先写最小 IE 壳）打开同一地址。能进 → 做 20–30MB 壳。
- 两条都不碰重橙/Flash 中心；Flash 只以 DLL 形式放在我们目录里。

## 7. 客户端设计要点

- **B1（小体积）**：C#/WinForms（x86）+ WebBrowser 控件（IE 内核）+ 打包 `Flash32_34_0_0_376.ocx`，按用户在 `HKCU\Software\Classes\CLSID` 注册，退出可清理；加载 `https://huoying.qq.com/server/website/`，cookie 持久化，全屏。
- **A1（便携 Chromium 87 + 小启动器）**：`--app=` 无地址栏 + 独立 user-data-dir + `--ppapi-flash-path` / `--ppapi-flash-version`；预置站点 Flash 权限。
- **A2（选定，Electron 11.5.0）**：Chromium 87 内核，最后一个支持 Pepper Flash 的 Electron（12.x 起没有 Flash）。要点：
  - `app.commandLine.appendSwitch('ppapi-flash-path', ...)`、`('ppapi-flash-version', '34.0.0.376')`，必须在 app ready 之前调用。
  - `BrowserWindow({ webPreferences: { plugins: true, sandbox: false, contextIsolation: true, nodeIntegration: false } })`。
  - Flash DLL 放 `resources/flash/pepflashplayer64_34_0_0_376.dll`；Windows 路径用 `\`，架构必须 x64 对 x64。
  - 绿色化：`electron-packager` 输出文件夹；`app.setPath('userData', <app目录>\data)`；不写系统目录，zip 分发。
  - 登录弹窗：Electron 11 用 `webContents.on('new-window', ...)` 放行（`setWindowOpenHandler` 是 12 之后才有）；cookie 用默认 session 持久化。
  - 全屏、GPU 不要禁用；`wmode=direct` 的 Stage3D 依赖 GPU。
  - 可用 `session.webRequest` 或 `--host-resolver-rules` 挡掉 `flash.cn`、`geo2.adobe.com`。
- 共同必做：Flash 权限/注册、cookie 持久化、全屏、GPU（Stage3D）。

### 不安装 Flash 时怎么拿运行时（v0.5）

- 广告来自重橙的「Flash 中心 / Flash Helper Service」，不是 Flash DLL 本身；我们**不运行任何 Flash 安装器**。
- 做法：从一份**可验证的干净 Flash 包**（Adobe 签名）里用 7-Zip 解出 `pepflashplayer64_34_*.dll` 或 `Flash.ocx`，只放进 app 目录；不写系统目录、不注册服务、不联网更新。
- 来源已确定：`darktohka/clean-flash-builds` v1.54（Flash 34.0.0.376，用 FlashPatch 打了补丁）。7z 包 28.3MB，SHA-256 `19A8D103…BD31`；内含 PPAPI/NPAPI/ActiveX 的 32/64 位与调试版。
- 需要的两个文件已解出（未运行）：`flash64/pepflashplayer64_34_0_0_376.dll`（PPAPI x64，15.3MB，SHA-256 `CB91E458…AF6F2`）；`flash32/Flash32_34_0_0_376.ocx`（ActiveX x86，11.3MB，SHA-256 `4E1CAA0B…CC42`）。
- 补丁内容（FlashPatch 说明）：去掉对 Flash Helper Service 的依赖、去广告、去区域锁、去休眠 OOD killswitch、去企业 phone-home、去激活检查。
- 注意：打过补丁后 **Windows 会显示签名 HashMismatch**（文件被改过），这是正常的；信任来自仓库/FlashPatch（MIT）+ 发布页，不来自 Authenticode。不要运行包里的 `FlashPatch.exe` 或 Clean Flash Installer。
- 额外保险：客户端里把 `flash.cn`、`geo2.adobe.com` 等域名请求挡掉（Chromium 的 host-resolver-rules），进一步断掉联网习惯。
- 体积取舍：Chromium 绿色版约 180–220MB（可压到约 80–100MB 分发）；IE 版约 25–40MB，但需 HKCU 按用户注册（可逆），且依赖 IE 引擎。

### ActiveX / PPAPI / NPAPI 怎么选（v0.6）

选哪种不取决于游戏，取决于**宿主容器**；三种都能跑这个 Flash 游戏（Stage3D 也都有）。

| 版本 | 给谁用 | 典型文件 | 我们要不要 |
| --- | --- | --- | --- |
| ActiveX | IE、IE WebBrowser 控件、Edge 的 IE 模式 | `Flash.ocx`（分 32/64 位） | 只有走 B（IE 壳）才要，选 32 位 |
| PPAPI | Chromium / Chrome 内核 | `pepflashplayer64_*.dll` / `pepflashplayer*.dll` | **要**，走 A 就选 64 位 |
| NPAPI | Firefox 85 以下、Safari | `NPSWF64_*.dll` / `NPSWF32_*.dll` | 不要（除非改用 Firefox 壳） |

三条注意：

1. 位宽必须和进程一致：64 位 Chromium → 64 位 PPAPI；32 位 IE 壳 → 32 位 ActiveX。混了就会"检测不到 Flash"。
2. 版本三选一即可：32.0.0.371（社区常用，避开 2021-01-12 停止逻辑）或 34.x；`--ppapi-flash-version` 必须和 DLL 实际版本一致。
3. 仍然只解 DLL、不跑安装器。PPAPI 最干净：不需要注册表、不需要 Flash Helper Service，用 `--ppapi-flash-path` 直接加载。

## 8. 待确认

1. 形态确认：Electron 11 绿色版（zip 解压即用），不做安装包？
2. Flash 用 clean-flash-builds 的补丁版（已下载、已解出，未运行安装器）？
3. 允许我下载 Electron 11.5.0（74.5MB）做一次 Flash 加载测试吗？（不登录游戏、不写系统目录）
4. 要记住登录 / 多开 / 全屏 / 托盘吗？

## 9. 下一步

- 已完成：Electron 11 最小壳、绿色 userData、Flash 参数、自检/截图入口；产物在 `../dist`，不打包压缩包。
- 待验证：在桌面运行 `GameCase.exe`，确认 Flash 加载、QQ 登录、Stage3D；DSH 沙箱内 Electron 的 IPC 被拦，无法代跑。
- 根据反馈再修：Flash 未加载、登录弹窗、全屏、单实例/托盘。

## 参考

- 官网：https://huoying.qq.com/main.shtml
- 微端下载：https://dldir1.qq.com/box/QQmicrogamebox/release/1103286479/1/HYRZ_latest.exe
- 游戏入口：https://game.huoying.qq.com/main.html
- 登录/选服：https://huoying.qq.com/server/website/
- Flash 中国官网：https://www.flash.cn/
- Flash 支持说明（Chromium <88）：https://www.flash.cn/support/help.html
