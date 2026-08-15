# 示例：Fabric 1.21.4 + 腾讯云镜像

这是插件**真实生成**的示例工程（冒烟测试产物），展示附加式镜像的完整效果。

**生成参数**

```json
{
  "loader": "fabric",
  "mcVersion": "1.21.4",
  "loaderVersion": "0.16.10",
  "mappings": "official",
  "loomVersion": "1.9-SNAPSHOT",
  "fabricApi": "0.110.0+1.21.4",
  "mirror": "tencent",
  "projectName": "demo-mod",
  "modId": "demomod",
  "group": "com.example"
}
```

**镜像落地位置（对照检查）**

- `settings.gradle`：加载器官方 Maven + **腾讯云镜像** + `mavenCentral()` + `gradlePluginPortal()`（官方保留）
- `build.gradle`：**腾讯云镜像** → Fabric Maven → `mavenCentral()`
- `gradle.properties`：MC / loader / Fabric API 版本

> 注意：本示例中的作者 / 许可证为默认占位（`Test` / MIT），仅供结构参考；实际生成时填写自己的信息即可。
