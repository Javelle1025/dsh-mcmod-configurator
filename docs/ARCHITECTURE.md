# 架构

## 总览

动态 Cordis 插件，宿主半 + 浏览器半：

```
src/
├── host.js      # 宿主半（DSH Node.js 进程）
└── client.js    # 浏览器半（Web GUI 页面）
```

两半通过 **Package 私有 JSON RPC**（Client → Host，`host.call` / `harness.handle`）通信。

## 宿主半（host.js）

依赖服务：`fs`（文件）、`shell`（命令）、`timer`（超时）；可选：`web`（在线版本）、`sandboxPolicy`（工作区根）。

职责模块：

| 模块 | 能力 |
| --- | --- |
| 版本解析 | 在线抓取官方元数据：Fabric meta（game/loader/yarn）、Fabric/NeoForge/Forge Maven metadata、Forge promotions；失败回退内置版本表（`BUNDLED`） |
| 环境探测 | `java -version`、`JAVA_HOME` 推导、`gradle --version` |
| 脚手架生成 | 按加载器 / MC 版本生成完整 Gradle 工程（Groovy DSL），自动适配 JDK / Gradle / Loom / ForgeGradle / NeoGradle / Forge 旧版模板 |
| 镜像处理 | `MIRRORS` 表 + 附加式仓库注入 + wrapper `distributionUrl` 改写（保留官方注释） |
| 构建运行 | 后台 `gradlew.bat build`（增量 `readOutput`）、wrapper 自动生成、`GRADLE_USER_HOME` 重定向进工作区 |
| 工具注册 | `harness.defineTool` + `registerTool` 注册模型工具 `mcmod` |

RPC 方法（`harness.handle`）：

| 方法 | 说明 |
| --- | --- |
| `mcmod/versions` | 可选 MC / 加载器版本 + 推荐组合（`live` / `bundled`） |
| `mcmod/env` | 检测 Java / Gradle |
| `mcmod/scaffold` | 校验 → 生成工程（`fs.writeText`） |
| `mcmod/build` | 启动构建（后台进程） |
| `mcmod/buildPoll` | 增量日志 + 状态 + 沙箱事实 |
| `mcmod/buildKill` | 停止构建 |

## 浏览器半（client.js）

- 注册在槽位 `tool.view.cordis`（key `self`，即最新 `cordis_run` 卡片内）
- React（无 JSX，`React.createElement`）+ 包级样式（`styles.insert`）
- 状态驱动表单：加载器 / 版本 / 镜像 / 项目参数；按钮触发 RPC
- 构建日志：`timer.interval` 轮询 `mcmod/buildPoll`，`<pre>` 自动滚动

## 版本自动适配规则

| MC 版本 | JDK | Gradle（默认） | 加载器工具链 |
| --- | --- | --- | --- |
| ≤ 1.15.2 | 8 | 6.8.3 | ForgeGradle 4 + mcmod.info |
| 1.16.x | 8 | 7.6.4 | ForgeGradle 5 + mods.toml |
| 1.17 – 1.20.4 | 17 | 8.5 | ForgeGradle 6 / Loom 1.6 / NeoGradle 7.0.80 |
| ≥ 1.20.5 | 21 | 8.10.2 | Loom 1.9-SNAPSHOT / NeoGradle 7.0.145（1.21.5+ 建议 NeoGradle 8.x） |

## 数据安全

- 所有跨进程数据为纯 JSON（仅标量 / 数组 / 对象），不序列化运行时对象
- 构建进程 / 定时器 / 槽位 / 工具均随插件生命周期自动清理（Cordis Fiber）
- 生成目录限制在工作区内（`sandboxPolicy.workspaceRoot` 校验）
