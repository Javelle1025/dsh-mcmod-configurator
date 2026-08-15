# 安装到 DeepSeek Harness（DSH）

本插件是 DSH 的**动态 Cordis 插件**（宿主半 + 浏览器半），通过 DSH Web GUI 的 Cordis 插件流程加载。

## 前置条件

- DSH 运行时与 Web GUI（http://127.0.0.1:3080 或部署地址）
- 宿主需提供服务：`fs`、`shell`、`timer`（硬依赖）；`web`、`sandboxPolicy`（可选，缺失时自动降级）
- 构建模组时：本机安装对应 JDK（8 / 17 / 21）与 Gradle（或由 IDE 生成 wrapper）

## 加载步骤

1. 打开 DSH Web GUI，在会话中输入 `@cordis` 或使用 Cordis 插件面板；
2. **定义插件**（`cordis_define`）：
   - `plugin.kind = "new"`，`idPrefix = "mcmod"`
   - `code.host`：粘贴 [`src/host.js`](../src/host.js) 的完整内容
   - `code.client`：粘贴 [`src/client.js`](../src/client.js) 的完整内容
3. **激活**（`cordis_run`）：
   - `pluginId` / `packageId` 使用上一步返回的 ID，`mode = "run"`
4. **授权**：在 Run 卡片点击授权——
   - 单次勾选（✓）：仅授权当前版本
   - 双次勾选（✓✓）：授权该插件的后续所有版本

## 验证

激活后，Run 卡片内会出现「Minecraft 模组环境配置器」面板；同时模型工具 `mcmod` 注册完毕，可在对话中直接调用：

```
mcmod action=versions loader=fabric mcVersion=1.21.4
mcmod action=scaffold loader=fabric mcVersion=1.21.4 mirror=tencent projectName=my-mod
```

## 故障排查

| 现象 | 原因 / 处理 |
| --- | --- |
| 环境检测 / 构建报「sandbox backend unavailable」 | 宿主命令沙箱后端不可用（如 Windows ACL runner 要求临时目录在工作区外）；调整工作区位置或部署策略 |
| 版本列表来自「离线内置表」 | `web` 服务不可用；属正常降级，可手动填写版本，或联网后点「刷新版本」 |
| 首次构建极慢 | 首次需下载 Minecraft / 依赖；使用镜像源（docs/MIRRORS.md）可显著加速 |
