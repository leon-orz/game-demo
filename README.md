# 游戏匣（GameCase）

绿色免安装的 Flash / 网页游戏盒子：内置 Chromium 87 + 干净 Flash 34。目前用来玩火影忍者OL，也可以打开其他老 Flash 页面，或挂载自己开发的网页游戏目录。

- 只产出 `dist/` 目录，**不打包压缩包**；需要分发时自己压缩 `dist/`（不含 `data/`）。
- 待做功能记录在 `ROADMAP.md`。

## 运行

1. 把整个目录（`dist/`）放到可写位置（别放 `Program Files`）。
2. 双击 **`GameCase.exe`**（本机也可以用 `启动.lnk`），打开启动器首页。
3. 点游戏卡片，或在地址栏输入网址回车，每个入口开一个独立窗口。

- 想跳过首页直接进火影OL：双击 **`启动-火影OL.lnk`**（等价于 `GameCase.exe --game`）。
- 数据（cookie、缓存、最近打开、下载）都在 `data/`；删掉整个目录就是卸载。
- 缓存大了可以双击 `清理缓存.bat`（只清缓存，不动登录 cookie）。
- 未签名：Windows SmartScreen 提示时点「更多信息 → 仍要运行」。

### 快捷键

| 按键 | 作用 |
| --- | --- |
| `Ctrl+L` | 聚焦启动器地址栏 |
| `Ctrl+W` | 关闭当前窗口 |
| `Ctrl+R` / `F5` | 刷新 |
| `Ctrl` + `+` / `-` / `0` | 缩放 / 复位缩放 |
| `Alt+←` / `Alt+→` | 后退 / 前进 |
| `F11` | 全屏 |
| `F12` | 开发者工具 |

## 添加更多游戏 / 本地游戏

编辑 `dist\resources\app\games.json`，重启客户端生效：

```json
{
  "games": [
    { "name": "火影忍者OL", "url": "https://huoying.qq.com/server/website/", "description": "登录 / 选服 / 进游戏" },
    { "name": "我的游戏", "path": "D:\\mygame", "description": "本地开发目录" }
  ]
}
```

- `url`：联网页面；
- `path`：本地目录，客户端会起一个只监听 `127.0.0.1` 的静态服务器并打开它，改完按 F5 就能看到效果。

说明：部分页游已经转 H5、或强制要求官方微端/客户端登录，Flash 壳不一定都能跑；能不能跑以实际打开为准。

## 缓存

- 网页游戏的静态资源由 Chromium 自己的磁盘缓存负责，目录在 `data\Cache`，重复进游戏不用重下。
- 客户端把缓存上限调到了 **1GB**（媒体缓存 256MB）；`清理缓存.bat` 只清缓存。
- 想让某个游戏更快：完整进一次、把常用界面点一遍，资源就进缓存了。
- 自己开发的游戏建议用 `path` 本地目录直接读磁盘，或在页面里用 Service Worker / Cache API 做离线缓存。
- 缓存的是本机访问副本，加速自己玩没问题；不要把别人的游戏资源打包再分发。

## 为什么这样配启动参数

| 参数 | 原因 |
| --- | --- |
| `--no-sandbox` | 打补丁的 Flash 插件必须的，否则提示「无法加载插件」 |
| `--in-process-gpu` | 这台机器上 Chromium 87 的独立 GPU 进程会崩（`0xC0000005`），放主进程才能用上 NVIDIA 硬件加速 |
| `--ppapi-flash-path` / `--ppapi-flash-version` | 指向内置的干净 Flash 34.0.0.376 |
| `--disk-cache-size` / `--media-cache-size` | 磁盘缓存 1GB / 媒体缓存 256MB |
| `--ignore-gpu-blocklist` 等 | 确保 GPU 不被列入黑名单，开光栅化/零拷贝 |

程序目录会自动生成 `gpu.json`、`diagnostics.json`、`electron.log`，用来查 GPU/Flash 状态。

## 构建

要求：Windows 10/11 x64、Node.js 18+、7-Zip（默认 `C:\Program Files\7-Zip\7z.exe`）。

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build.ps1
```

可选参数：

- `-Lean`：额外删掉 SwiftShader/Vulkan 软件渲染兜底，省约 8MB（没有独显的机器会跑不起来）；
- `-Force`：重新下载 Electron / Flash 包。

构建会自动把 `dist\data`（登录/cookie/最近打开）挪出来再放回去，不会丢登录状态。

## 目录

```
app/
  main.js             # 入口：单实例、IPC、下载、模式分发
  lib/config.js       # 路径、URL、UA
  lib/switches.js     # 启动参数、webPreferences
  lib/windows.js      # 启动器窗口、游戏窗口、弹窗、快捷键、右键菜单
  lib/diagnostics.js  # gpu.json / diagnostics.json / selftest / probe
  lib/store.js        # games.json、最近打开
  lib/localserver.js  # 本地游戏目录的 127.0.0.1 静态服务器
  games.json          # 游戏/站点列表
  home.html           # 启动器首页
  home-preload.js     # 首页 IPC 桥
  flash/              # 构建时解出的 PPAPI Flash（不入库）
scripts/
  build.ps1
  fetch.js
tools/
  selftest.bat
  清缓存.bat
docs/
  火影忍者OL-可玩方案.md  # 路线选型与实测记录（历史方案，实现以本文件为准）
build/ vendor/ dist/  # 构建缓存与产物（不入库）
vendor/reference/     # 参考用二进制（官方微端安装器等，不入库）
ROADMAP.md            # 待做功能
```

## 体积

- 程序本体（不含 `data/`）：约 179MB；`-Lean` 后约 171MB。
- `GameCase.exe` 本体 120MB（Electron/Chromium 的 V8 和 Blink 在里面），没法再压。
- `data/` 是运行时缓存，不参与分发；`清理缓存.bat` 可以回收。

## 自检

```powershell
dist\GameCase.exe --selftest   # 写 dist\selftest.json，检查 Flash 插件是否加载
dist\GameCase.exe --probe      # 打开游戏页并截图到 dist\probe.png
```

也可以直接双击 `dist\自检.bat`。

## 已知限制

- Chromium 87 已 EOL；只用来跑可信的旧 Flash 页面，别登录网银、邮箱等敏感站点。
- Flash 用的是 clean-flash-builds 的补丁版（去掉 Helper/广告/区域锁/killswitch），Windows 会显示签名 HashMismatch，这是补丁造成的，不是文件损坏。
- `--no-sandbox` 是 Flash 的妥协，安全性低于正常浏览器。
- 目前是多窗口结构，没有标签页、书签、扩展系统。
