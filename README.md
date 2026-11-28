# 我的导航

一个以浅绿色为主的个人网站导航页，将常用网站集中展示，支持分类、搜索、拖动排序和本机配置保存。

项目位于 **Navigation Menu** 文件夹：

- **网页界面**：`index.html`，包含页面样式、图标和交互功能。
- **网站配置**：`config.json`，管理网站名单、分类、常用顺序和偏好。
- **自动发布**：提交配置后，由 GitHub Actions 生成网页并发布到 GitHub Pages。

详细需求、文件结构、首次发布和日常维护方法，请查看：

**[Navigation Menu：需求与使用说明](Navigation%20Menu/README.md)**

日常维护流程：在网页中调整 → 导出 JSON → 更新 `Navigation Menu/config.json` → 提交并等待自动发布。
