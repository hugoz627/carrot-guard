# 网页与微信小游戏验收记录

本次在 macOS 上使用 Node.js 25.9.0、npm 11.12.1、Vitest 4.1.12、Vite 7.3.8 和 Playwright 驱动的 Chrome 159.0.8154.113。

## 如何复测

先运行 `npm ci` 安装依赖，再按表中顺序执行。端到端测试直接读取 `dist/`，改动源文件后需要重新构建。

| 命令 | 实测结果 | 检查范围 |
| --- | --- | --- |
| `npm test` | 4 个文件，118/118 通过 | 17 项基础行为、39 项扩充行为、16 关各 3 项地图与战斗仿真、14 项跨端与微信模拟测试 |
| `npm run build` | 通过 | TypeScript 严格检查和 Vite 生产构建，20 个模块，0 错误 |
| `npm run e2e` | 3/3 视口通过 | 33 张截图，外部请求、控制台错误、页面异常均为 0 |
| `npm run build:minigame` | 通过 | TypeScript 严格检查、Vite 单脚本构建、游客配置，合计 87,828 字节 |
| `npm run e2e:minigame` | 模拟 wx 环境通过 | 13 张截图，网络请求、控制台错误、页面异常均为 0 |

[Playwright 脚本](../tests/browser.mjs) 在回环地址临时启动 Vite 预览，关闭服务工作线程，拦截并记录跨源请求。遇到外部请求、`console.error` 或 `pageerror` 即判失败。优先使用 `CHROME_PATH` 指定的浏览器，其次检查 Playwright Chromium，最后使用系统 Chrome。缺少浏览器时可在联网环境运行 `npx playwright install chromium`。依赖和浏览器缓存不随仓库分发。

## 行为测试

- [基础行为](../tests/battle.test.ts)覆盖弯道和双路、固定时间步、首版七种炮塔的伤害与控制、多格占地、隐藏塔、暂停布阵、集火、买卖、分裂、失败、银萝卜和最佳奖章合并。
- [扩充行为](../tests/expansion.test.ts)逐级检查闪电跳数与来源、优先拆除和无道具时的船锚弹射，验证毒雾的半秒伤害和护甲恢复、磁铁命中和附近击破时的收入。
- 怪物检查包括泡泡吸收及只破一次、花灵治疗上限、幽灵的周期潜行和七种炮塔的显形效果、财宝怪逃脱与击杀金币雨。四位首领都检查预警先于施法、周期重复及各自的技能效果，另测提前摇醒、寒风持续时间、半血增援和星盾。
- 地图检查包括高地的射程和伤害、滑冰与浅滩的格内外速度、双路星门交换、连线下可建塔，以及三类盲盒奖励在不同时间切片下保持一致。每关炮塔池都要有 5～7 种不重复的塔，菜单外建塔会被拒绝，隐藏塔可以例外。
- 急救检查包括全场冰冻 3.5 秒、后来出场的怪物也冻结、暂停期间冷却不减少、护盾只挡一次且能抵挡首领啃咬。存档检查包括旧版通关记录、音频开关、原雪原入口、逐关解锁、金萝卜去重、试穿、装扮持久化和异常存储回退。

## 16 关仿真

[布阵方案与断言](../tests/simulation.test.ts)以左上角为零点，每个指令依次记录横坐标、纵坐标、塔种、目标等级。每秒尝试按顺序建造或升级，金币不足时等待。战斗引擎按每秒 60 步推进，限时 600 秒。全程不集火、不摇醒、不主动使用急救技能，保留正常拆道具、隐藏塔和盲盒产生的效果。每张地图还独立启动一局空防，断言最终失败。

| 关卡 | 波数 | 地图校验 | 布阵结算 | 剩余道具 | 空防 |
| --- | ---: | --- | --- | ---: | --- |
| 1-1 新手菜园 | 8 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 1-2 风车回廊 | 10 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 1-3 田园首领战 | 12 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 1-4 蘑菇迷宫 | 11 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 2-1 冰晶小径 | 10 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 2-2 双路雪堡 | 12 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 2-3 霜王决战 | 14 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 2-4 极光冰原 | 12 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 3-1 椰影沙滩 | 10 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 3-2 珊瑚湾口 | 11 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 3-3 沉船宝藏 | 12 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 3-4 海湾船长战 | 13 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 4-1 萤火小径 | 11 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 4-2 星门回廊 | 12 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 4-3 双星交错 | 12 | 通过 | 10/10，金萝卜 | 0 | 失败 |
| 4-4 星夜终局战 | 14 | 通过 | 10/10，金萝卜 | 0 | 失败 |

## 浏览器实战与截图

桌面视口 1280×800，使用虚拟时钟压缩等待。横屏 844×390、竖屏 390×844 使用 Chrome 触控模拟、真实时钟和两倍像素密度。三个视口都在独立浏览器环境中载入首版格式的 `carrot-guard.v1` 样例，确认 3 枚金萝卜、音频关闭、旧奖章和可穿戴草帽，随后通过界面切换装扮和关卡。未向战斗注入金币或生命。截图时检查页面边界、按钮宽度以及战盘与急救按钮、提示栏的位置。

| 截图 | 检查内容 |
| --- | --- |
| [换装首页](screens/home.png) · [装扮](screens/wardrobe.png) | 草帽生效，五套造型、已得数量和解锁门槛，音乐、音效独立切换 |
| [炮塔](screens/guide.png) · [怪物](screens/monsters.png) · [地形与机关](screens/terrain.png) | 三类分别为 11、15、5 项，怪物包含分裂体、召唤物和四位首领 |
| [旧存档](screens/levels.png) · [田园](screens/levels-garden.png) · [雪原](screens/levels-frost.png) · [海湾](screens/levels-bay.png) · [星空](screens/levels-cosmos.png) | 各主题 4 张实时小地图，锁定和试玩状态、奖章、装扮入口 |
| [新手菜园](screens/garden.png) · [金萝卜](screens/victory.png) · [空防失败](screens/defeat.png) | 暂停、轮盘和边缘菜单、买卖升级、集火、隐藏瓶子炮、提前开波和 2×，胜负后重开 |
| [重踏预警](screens/boss.png) · [眩晕](screens/stun.png) | 1-3 首领血条及重踏，点击眩晕塔直接摇醒，再次点击打开升级菜单，继续打到胜利 |
| [蘑菇迷宫](screens/maze.png) · [连锁闪电](screens/lightning.png) | 高地、盲盒、花灵和泡泡，电弧连接多个目标 |
| [双路雪堡](screens/frost.png) · [极光冰原](screens/aurora.png) · [霜原巨兽](screens/frost-boss.png) | 检查上下入口动态像素，冰道、财宝怪及护卫首领实战 |
| [椰影沙滩](screens/bay.png) · [章鱼船长](screens/captain.png) | 3-1 精选六塔、高地船锚、护盾与冰冻，拆开盲盒后确认隐藏闪电链塔的售卖价格。3-4 进入首领波 |
| [星门回廊](screens/portal.png) · [双星交错](screens/crossing.png) | 检查传送后的出口动态像素，双入口与两条有向连线 |
| [星盾预警](screens/golem-warning.png) · [暗影魔像](screens/golem.png) · [终局结算](screens/final.png) | 4-4 通过正常建塔升级打到末波，出现预警和护盾，满血全清，皇冠生效，最后一关不再显示下一关 |
| [横屏建塔](screens/mobile-landscape.png) · [竖屏海湾](screens/mobile-portrait.png) · [竖屏田园](screens/mobile-garden.png) | 触控暂停和建塔、六塔和七塔轮盘、方向提示、独立急救区 |
| [竖屏选关](screens/mobile-levels.png) · [竖屏图鉴](screens/mobile-guide.png) · [图鉴末尾](screens/mobile-guide-boss.png) | 两列选关布局，图鉴完整条目和滚动提示，末尾可见四位首领 |

逐张检查后，缩减了桌面图鉴的行距和内边距，修复面板越界。竖屏图鉴按整行显示并补上滚动提示。冰道箭头改为从实际路线计算方向，星门增加连续有向连线。将急救提示移到棋盘下方，避免挡住船长帽。首领绘制在弹道和金币前方，降低冰冻覆盖层的不透明度，保留预警和面部细节。修复后重新截图并复查。

## 微信小游戏构建与单元测试

[独立构建](../vite.minigame.config.ts)从 `src/minigame/main.ts` 生成单个离线脚本，另复制两份配置。通过 `wc -c minigame/*` 统计未压缩字节数，整包远低于 4 MB。

| 文件 | 字节 | 内容 |
| --- | ---: | --- |
| `game.js` | 87,590 | 共享游戏核心、Canvas 绘制与微信平台接入 |
| `game.json` | 65 | 横屏、隐藏状态栏 |
| `project.config.json` | 173 | 游客标识 `touristappid`、`isGameTourist`、小游戏类型和项目名 |
| 合计 | 87,828 | 三个文件 |

[新增 14 项测试](../tests/minigame.test.ts)在 Node.js 中运行，未连接微信客户端。

- 严格模拟的 2D 上下文不提供 `Path2D`、`roundRect` 或 `ellipse`。绘制全部 16 关地形、角色、装扮、图标与弹道，检查保存和恢复配对、坐标有限、相对指令、连续参数、闭合、曲线反射与指数写法。
- 对 844×390、568×320、932×430、1024×768、667×375 五组安全区与胶囊尺寸，检查首页、弹窗、选关、战斗、失败结算的按钮边界和相交情况，验证像素比上限为 3。另遍历 12×7 格上的五、六、七塔轮盘及升级售卖布局。
- 模拟触摸开始、移动、结束和取消，检查旋转后坐标、图鉴全部 31 个条目、试玩试穿、暂停建塔买卖、按住预览、集火切换、隐藏塔、点醒、萝卜弹跳、开波、倍速、冰冻、护盾、胜负和重开。点醒用例单独设置眩晕状态。1-1 通过触摸布阵逐帧打到金萝卜全清，进入 1-2 后空防失败。
- 检查同步读写、损坏存档、存储异常、重建实例后恢复进度和偏好，以及窗口接口降级。模拟缺失或抛错的音频接口及仅支持缓冲区播放的上下文，验证前后台和音频中断交错时的静音状态。

## 模拟 wx 环境实战与截图

[模拟脚本](../tests/minigame.mjs)通过 Playwright 在本地 Chrome 中加载交付的 `minigame/game.js`。测试宿主提供两张 Canvas、内存存储、微信事件回调、可控帧时钟与截图标牌。小游戏入口本身不依赖网页界面。测试禁用 `Path2D`、`roundRect` 和 `ellipse`，拦截所有网络请求。游戏视口为 844×390，像素比为 2，左右各预留 47 像素、底部预留 21 像素。顶部另有 28 像素的说明条，右上角胶囊为宿主示意。

脚本按画面文字和战盘坐标发送触摸事件，每帧推进 120 毫秒，检查实际金币扣款。未注入金币、生命或结算结果。1-1 和 4-4 均获得金萝卜与全清奖章，1-1 空防失败。最后保留模拟存储、丢弃画布和事件回调，重新执行入口，检查累计金萝卜数、奖章和试玩解锁。

| 模拟 wx 截图 | 亲检内容 |
| --- | --- |
| [首页](screens/wx-home.png) · [衣柜](screens/wx-wardrobe.png) | 标题、主角、音频开关、五套装扮和解锁条件 |
| [炮塔](screens/wx-guide.png) · [怪物末页](screens/wx-monsters.png) · [地形](screens/wx-terrain.png) | 价格、说明换行、四位首领同页、关闭按钮避让 |
| [选关](screens/wx-levels.png) · [重载](screens/wx-reload.png) | 田园小地图、锁定态、试玩开关与奖章 |
| [轮盘](screens/wx-wheel.png) · [升级](screens/wx-upgrade.png) · [边缘](screens/wx-edge.png) | 暂停建塔、射程圈、价格、右下角展开与金币不足置灰 |
| [星空首领](screens/wx-boss.png) | 末波的暗影魔像、血条、星盾预警与星门 |
| [胜利](screens/wx-victory.png) · [失败](screens/wx-defeat.png) | 金萝卜、全清、下一关、重开和选关 |

逐张复查时把装扮入口的皇冠移回按钮内，让背景粒子避开按钮，按语义换行以免图鉴标点或百分号单独成行。四位首领集中在末页，轮盘图标与塔名分开，暂停与重开的触摸范围也做了调整。修订后重新生成并核对了全部 13 张截图。

## 微信开发者工具实测记录

**服务端口已开启，小游戏启动未能验证。** 本机使用 macOS 稳定版 `1.06.2504060`。没有取得可供检查的游戏画面，未生成 `wx-ide-*.png`。上方 13 张截图均来自 Chrome 模拟 wx 环境。

### 服务端口与首次导入

前次在 CLI 的 `Enable IDE Service` 提示中两次确认开启均收到 `wait IDE port timeout`。本次在开发者工具的「设置 → 安全设置」中手动开启「服务端口」，确认状态为 `Enabled`，官方 CLI 可以连接。

最初的项目已声明 `"compileType": "game"` 和 `"appid": "touristappid"`。通过 CLI 打开后，工具显示 `Mini Program Mode`，模拟器查找小程序的 `app.json`。在项目管理器选择「小游戏 → 导入」，指向 `minigame/` 并选择「不使用云服务」，表单返回以下提示。

```text
touristappid is Mini Program AppID, please enter Mini Game AppID
```

另用仓库外的副本只保留 `game.js`、`game.json`，在导入表单填写 `touristappid` 时工具提示 `No AppID`。未改用测试号或私人 AppID，未切换登录状态，未启用云服务。

### 补齐小游戏游客标记后复测

在[构建源配置](../src/minigame/config/project.config.json)加入 `"isGameTourist": true`，保留小游戏类型和游客标识。构建脚本校验这三个字段并复制配置到 `minigame/`。在临时副本中分别删除 `compileType`、`appid`、`isGameTourist`，三次构建都按预期停止。使用完整配置在仓库根目录重建并针对交付目录复测。

```sh
npm run build:minigame
cli=/Applications/wechatwebdevtools.app/Contents/MacOS/cli
"$cli" open --project "$PWD/minigame"
"$cli" auto --project "$PWD/minigame" --auto-port 9420
```

以下依次为 `open` 和 `auto` 的终端输出，去除了终端控制字符。服务端口由本机工具分配。

```text
- initialize

✔ IDE server has started, listening on http://127.0.0.1:27414
- preparing
✔ open
```

```text
- initialize

✔ IDE server has started, listening on http://127.0.0.1:27414
- preparing
- Fetching AppID (touristappid) permissions
✔ Using AppID: touristappid
✔ auto
```

补标记后第一次在工具内检查时仍看到以下错误。仅凭 CLI 返回成功，无法确认小游戏进入了编译或运行阶段。

```text
Change AppID failed touristappid
Error: tourist appid
Error: app.json: app.json is not found in the project root directory
```

随后重试自动化时，前一次连接短暂占用了 `9420`，工具提示 `Port 9420 is in use (code 10)`。待端口释放后再对本项目运行 `auto` 并指定 `--trust-project`，输出与上方 `auto` 相同。使用 `miniprogram-automator` 0.13.0 连接后，分别为 `systemInfo()` 和 `screenshot()` 设置 7 秒和 12 秒的本地超时，两次探测脚本均输出以下内容。

```text
Connected to CLI automation
Automator connection timed out
```

再次读取开发者工具窗口时，界面自动化返回 `Computer Use server error -10005: cgWindowNotFound`。无法核对最后一次启动后的窗口状态，也无法确定问题是否与登录状态有关。复测仅覆盖此版本和此机器。两次构建的游戏脚本、横屏配置与原版本一致，只有项目配置新增了游客标记。文首的单元测试、网页和模拟 wx 测试均已重新运行。

### 独立小游戏测试号与手机预览

另一次复测使用仓库外的临时副本，保留仓库中的游客配置。官方 CLI 确认工具处于登录状态，可以打开和关闭该副本。通过应用路径和应用标识连接开发者工具时，界面自动化均返回 `Computer Use server error -10005: cgWindowNotFound`，未能操作「小游戏 → 导入 → 测试号」。

临时副本的 `compileType` 为 `game`，但仍使用 `touristappid`。没有取得可与其他项目比对的测试号，无法确认账号隔离，也未进入测试号编译或运行验收。因此未执行 `auto-preview` 和 `preview`，没有向手机推送预览，也没有生成备用二维码。临时项目已关闭，副本已清理。

### 待实测

取得独立小游戏测试号并核对项目类型和账号隔离后，先检查编译与运行日志、未处理的异常和外部请求，再检查首页和右上角实际胶囊，验证主题切换、选关、装扮和三类图鉴翻页。进入战斗后检查触控建塔、升级、售卖、集火、技能、倍速、暂停与波次推进。通关后记录奖章、试玩开关、装扮和音频偏好，重新编译并逐项比对。工具内验收通过后再进行手机预览。微信真机、不同基础库、真实触控延迟、音频听感及帧率仍未验证。未上传或发布线上小游戏。

## 验证边界

- 全部 16 关的无急救满血全清和空防结果来自引擎仿真。浏览器完整打通 1-1、1-3、4-4，另验证 1-1 失败、2-4 与 3-4 首领波及部分关卡开局。未逐关进行真人难度评估。
- 手机为 Chrome 模拟，未验证实体手机、Safari、Firefox 或长时间运行帧率。竖屏棋盘和轮盘较小，建议横屏。
- 音频测了开关、存档和运行时异常，未通过扬声器或耳机评估音量、听感与延迟。
- 网页版离线游玩需本机已有构建文件和静态服务器。存档按浏览器和站点隔离，无云同步。
