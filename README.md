# DSH Minecraft 模组环境配置器（MC Mod Environment Configurator）

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![MC](https://img.shields.io/badge/Minecraft-1.12.2%20→%20latest-blue)](docs/MIRRORS.md)
[![Loaders](https://img.shields.io/badge/Loaders-Fabric%20·%20NeoForge%20·%20Forge-green)](docs/USAGE.md)

> DeepSeek Harness（DSH）动态 Cordis 插件：一键配置 / 生成**全版本** Minecraft 模组开发环境，支持 **Fabric · NeoForge · Forge** 三大加载器。自动解析版本、生成完整 Gradle 工程、后台构建；内置**国内镜像源**加速下载（附加式，官方源始终保留）。

**English abstract:** A dynamic Cordis plugin for DeepSeek Harness that scaffolds and configures Minecraft mod development environments for **Fabric / NeoForge / Forge** across all Minecraft versions — auto version resolution, full Gradle projects, background builds, and **additive** China mirror sources (Aliyun / Tencent / Huawei / custom) that never replace official repos, so users worldwide can just pick the official source.

## 目录

- [特性](#-特性)
- [快速开始](#-快速开始)
- [使用](#-使用)
- [镜像源](#-镜像源)
- [版本覆盖](#-版本覆盖)
- [示例工程](#-示例工程)
- [架构](#-架构)
- [已知限制](#-已知限制)
- [License](#-license)

## ✨ 特性

- **三加载器全覆盖**：Fabric / NeoForge / Forge，MC 1.12.2 → 最新
- **全自动版本解析**：在线抓取官方元数据（Fabric meta、Forge promotions、NeoForge/Forge Maven），网络不可用时回退内置版本表
- **环境自动适配**：按 MC 自动选择 JDK（8 / 17 / 21）、Gradle 版本、Loom / ForgeGradle / NeoGradle；Forge ≤ 1.15.2 自动切换 ForgeGradle 4 + mcmod.info + 1.12.2 风格入口类
- **镜像源（附加式）**：阿里云 / 腾讯云 / 华为云 / 自定义，镜像在前加速、官方兜底；Gradle wrapper 发行版也走镜像并注释保留官方地址
- **交互式配置面板**：注册在 `cordis_run` Run 卡片内
- **模型工具 `mcmod`**：对话内直接调用（`scaffold` / `build` / `status` / `versions` / `env`）
- **后台 Gradle 构建**：增量日志轮询、一键停止、沙箱拦截检测、`GRADLE_USER_HOME` 重定向进工作区

## 🚀 快速开始

1. 按 [docs/INSTALL.md](docs/INSTALL.md) 把 `src/host.js` + `src/client.js` 加载为 DSH 动态插件并激活授权；
2. 在 Run 卡片面板选加载器 / MC 版本 / 镜像源，填项目参数，点「生成项目」；
3. 或在对话中直接说：`用腾讯云镜像 scaffold 一个 fabric 1.21.4 项目`；
4. 构建：面板「构建」按钮，或 `mcmod action=build projectDir=<项目路径>`。

## 🧭 使用

完整说明见 [docs/USAGE.md](docs/USAGE.md)。模型工具 `mcmod` 一览：

| action | 说明 |
| --- | --- |
| `scaffold` | 生成完整 Gradle 模组工程 |
| `build` / `status` / `buildKill` | 后台构建 / 进度查询 / 停止 |
| `versions` | 查询可选版本与推荐组合 |
| `env` | 检测本机 Java / Gradle |

## 🪞 镜像源

| key | 名称 | Gradle 发行版镜像 |
| --- | --- | --- |
| `official` | 官方源（默认） | `services.gradle.org` |
| `aliyun` | 阿里云 | `mirrors.aliyun.com/macports/distfiles/gradle` |
| `tencent` | 腾讯云 | `mirrors.cloud.tencent.com/gradle` |
| `huawei` | 华为云 | — |
| `custom` | 自定义 | — |

镜像**只增不换**：生成到工程仓库列表 = 加载器官方 Maven + 镜像 + 官方 Central / Plugin Portal；国外用户用默认 `official` 即纯官方工程。详见 [docs/MIRRORS.md](docs/MIRRORS.md)。

## 🗺 版本覆盖

| MC 版本 | JDK | Gradle（默认） | 工具链 |
| --- | --- | --- | --- |
| ≤ 1.15.2 | 8 | 6.8.3 | ForgeGradle 4 |
| 1.16.x | 8 | 7.6.4 | ForgeGradle 5 |
| 1.17 – 1.20.4 | 17 | 8.5 | ForgeGradle 6 / Loom 1.6 / NeoGradle 7.0.80 |
| ≥ 1.20.5 | 21 | 8.10.2 | Loom 1.9-SNAPSHOT / NeoGradle 7.0.145 |

内置版本表：Fabric 1.14.2+、NeoForge 1.20.1+、Forge 1.12.2+；在线可用时以官方元数据为准。

## 📁 示例工程

[`examples/fabric-1.21.4-tencent/`](examples/fabric-1.21.4-tencent/) — 插件真实生成的 Fabric 1.21.4 + 腾讯云镜像示例（含完整 Gradle 工程与附加式镜像落地位置对照）。

## 🏗 架构

```
src/
├── host.js      # 宿主半：版本抓取 / 环境探测 / 项目生成 / 后台构建 / 工具注册
└── client.js    # 浏览器半：配置面板（tool.view.cordis）+ 构建日志轮询
```

宿主 RPC：`mcmod/versions` · `mcmod/env` · `mcmod/scaffold` · `mcmod/build` · `mcmod/buildPoll` · `mcmod/buildKill`。详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## ⚠️ 已知限制

- **沙箱**：`mcmod/env` / `mcmod/build` 依赖宿主可用的命令沙箱后端（如 Windows ACL runner 要求临时目录在工作区外）；受限环境下 shell 命令会被拒绝并返回明确错误，脚手架（fs 写入）不受影响。
- **在线元数据**：`web` 服务不可用时自动使用内置版本表，加载器版本可手动填写。
- **首次构建**：需本机 JDK 与 Gradle（或 IDE 生成 wrapper）；首次构建下载量大，耗时长属正常。

## 📄 License

[MIT](LICENSE) © 2026 [piaobaishui](https://github.com/Javelle1025)
