# 镜像源

下载慢时使用国内镜像加速。**镜像为「附加」而非「替换」**：官方源始终保留，镜像排在依赖仓库前面，镜像缺的构件自动落回官方源。

## 内置镜像

| key | 名称 | Maven 仓库 | Gradle 发行版 |
| --- | --- | --- | --- |
| `official` | 官方源（默认） | Maven Central + Gradle Plugin Portal + 加载器 Maven | `services.gradle.org` |
| `aliyun` | 阿里云 | `maven.aliyun.com/repository/public`、`…/gradle-plugin` | `mirrors.aliyun.com/macports/distfiles/gradle` |
| `tencent` | 腾讯云 | `mirrors.cloud.tencent.com/nexus/repository/maven-public/` | `mirrors.cloud.tencent.com/gradle` |
| `huawei` | 华为云 | `repo.huaweicloud.com/repository/maven/` | — |
| `custom` | 自定义 | `customMirror` 参数指定的任意 Maven 地址 | — |

## 生效位置

1. **`settings.gradle`（pluginManagement）**：加载器官方 Maven →（镜像）→ `mavenCentral()` → `gradlePluginPortal()`
2. **`build.gradle`（repositories）**：（镜像）→ 加载器 Maven → `mavenCentral()`
3. **`gradle/wrapper/gradle-wrapper.properties`**：`distributionUrl` 指向镜像（阿里云 / 腾讯云），并**注释保留官方地址**，切回只需取消注释并删除镜像行

## 使用建议

- **国内网络**：构建时选 `tencent` 或 `aliyun`，wrapper 发行版下载也自动走镜像
- **国外用户**：直接使用默认 `official` 即可，生成的工程与纯官方工程完全一致
- **内网 / 公司 Nexus**：选 `custom` 并填写镜像地址
- 加载器官方 Maven（`maven.fabricmc.net` / `maven.neoforged.net` / `maven.minecraftforge.net`）无国内镜像，始终保持直连，两种模式一致

## 注意

- 镜像仓库若暂缺某构件，Gradle 会自动回退到官方源，构建不受影响
- 在线版本抓取（meta / maven-metadata）不经过镜像，仅在 `web` 服务可用时生效
