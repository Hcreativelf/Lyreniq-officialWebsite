# Lyreniq 官网

Lyreniq 是面向 Windows 10/11 x64 的通用乐器调音与音准分析工具。本仓库维护可独立部署的产品官网。[访问官网](https://hcreativelf.github.io/Lyreniq-officialWebsite/)

## 本地预览和发布

在仓库根目录执行以下命令后访问 `http://127.0.0.1:8000/`。

```powershell
node scripts/build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

构建脚本使用 Node.js 标准库。它将 `site/index.html` 模板和 `site/locales/` 文案生成为独立的静态页面，资源使用相对路径。根路径始终为英语，其他语言具有各自的路径，切换语言无需 JavaScript。新增语言时，在 `scripts/build.mjs` 注册语言并添加相应的翻译文件。构建会检查翻译字段。

仓库使用 GitHub Actions 作为 Pages 发布源。修改 `main` 中的网站源码、构建脚本或发布流程会触发部署，也可在 Actions 手动运行 [Deploy Lyreniq website](.github/workflows/pages.yml)。工作流仅发布构建产物 `dist/`。迁移到其他 Pages 域名时，更新构建脚本里的 `siteUrl`。

## 内容维护

- 本版以 Lyreniq 源码 `433e983c6526cfc6ec7bbd8560290e08663ab719` 的 README、开发计划 v2.0 和 Windows 发布说明为依据。更新版本信息前，比对软件仓库的发布说明和实际公开发行页。
- 三张产品截图来自 P8 隐藏 WebView2 验收。调音使用内置 A4 测试音，文件分析使用合成 WAV，参考音截图展示其选择和播放界面。
- 当前软件处于 `v0.1.0-rc.1` 候选阶段。公开分发获准且发行页有可公开访问的安装包后，再更新模板和各语言的发布区文案。
- 产品展示参考了 Linear 的主视觉构图和 Ableton Live 的功能浏览方式。[Linear](https://linear.app/) · [Ableton Live](https://www.ableton.com/en/live/)
