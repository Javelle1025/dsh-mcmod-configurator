# 使用指南

## 一、Run 卡片面板

激活后，面板显示在最新 `cordis_run` 卡片内。

| 区域 | 说明 |
| --- | --- |
| 加载器 | Fabric / NeoForge / Forge 切换 |
| Minecraft 版本 | 下拉选择（在线 / 离线内置表），可手动输入 |
| 加载器版本 | 自动解析（Forge 为构建号如 `47.2.0`，NeoForge 如 `21.1.142`），可覆盖 |
| 映射方式（Fabric） | 自动 / 官方映射（Mojmap）/ Yarn |
| Loom 版本（Fabric） | 默认按 MC 版本自动选择 |
| Fabric API | 自动解析；填 `no` 表示不依赖 Fabric API |
| NeoGradle 版本（NeoForge） | 默认按 MC 版本自动选择 |
| 镜像源 | 官方源 / 阿里云 / 腾讯云 / 华为云 / 自定义（附加式，见 MIRRORS.md） |
| 项目参数 | 项目名、modId、包名 group、显示名、作者、许可证、模组版本、描述、输出目录 |
| 操作按钮 | 环境检测 / 刷新版本 / 生成项目 / 构建 / 停止构建 / 刷新日志 |

生成的项目默认写入 `<工作区>/mcmods/<项目名>/`（输出目录可改）。

## 二、模型工具 `mcmod`

| action | 说明 | 常用参数 |
| --- | --- | --- |
| `scaffold` | 生成完整 Gradle 模组工程 | `loader` `mcVersion` `mirror` `projectName` `modId` `group` `author` … |
| `build` | 启动后台 `gradlew build` | `projectDir` `mirror` |
| `status` | 查询构建进度（增量日志） | `buildId` |
| `versions` | 查询可选版本与推荐组合 | `loader` `mcVersion` |
| `env` | 检测本机 Java / Gradle | — |

### 对话示例

```
给 1.20.1 生成一个 Forge 模组项目，项目名 my-forge-mod，作者 Piaobai
```
```
用腾讯云镜像 scaffold 一个 fabric 1.21.4 项目，modId=hello，group=com.piaobai
```
```
mcmod action=env
```

## 三、生成后的项目

生成的工程包含：

```
项目/
├── settings.gradle         # pluginManagement（加载器 Maven + 镜像 + 官方 Central/Portal）
├── gradle.properties       # MC / 加载器 / 模组版本
├── build.gradle            # 加载器插件 + 依赖 + Java 版本
├── .gitignore / LICENSE
└── src/main/
    ├── java/<group>/       # 入口类（主 + 客户端）
    └── resources/          # fabric.mod.json / mods.toml / neoforge.mods.toml / pack.mcmeta
```

后续开发：用 IDEA / VS Code 打开，`gradlew runClient` 启动游戏测试，`gradlew build` 产出 JAR 到 `build/libs/`。
