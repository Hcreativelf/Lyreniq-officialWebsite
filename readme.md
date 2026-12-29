# Lyreniq 官网

Lyreniq 是面向 Windows 10/11 x64 的通用乐器调音与音准分析工具。本仓库维护可独立部署的产品官网。[访问官网](https://hcreativelf.github.io/Lyreniq-officialWebsite/)

## 本地预览和发布

在仓库根目录执行以下命令后访问 `http://127.0.0.1:8000/`。

```powershell
node scripts/build.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

构建脚本使用 Node.js 标准库。它将首页模板和 `site/locales/` 文案生成为 11 种语言的静态页面，英文在根路径，其他语言在独立子目录，阿拉伯语保留 RTL。另生成 `/tuner/`、`/zh-cn/tuner/`、双语隐私与条款页，以及古筝、二胡和吉他双语调音指南。页面链接使用相对路径。

Web 调音器仅从 `site/web-tuner/` 读取 M7 的三个 ES 模块、WASM 和第三方许可声明。`scripts/web-tuner.SHA256SUMS.txt` 固定这五个文件的 SHA-256；构建与 `node scripts/check-web-tuner.mjs` 都会拒绝哈希不一致。`node scripts/check-site.mjs` 检查生成页面、本地资源链接、canonical/hreflang 与 RTL。在线调音只在用户点击后请求麦克风，音频留在浏览器本机，广告位默认隐藏。

仓库使用 GitHub Actions 作为 GitHub Pages 发布源。修改 `main` 中的网站源码、构建脚本、校验脚本或发布流程会触发构建和部署；工作流仅发布 `dist/`。构建时可用环境变量 `SITE_URL` 设置正式站点根 URL，供 canonical、hreflang 和分享预览使用，也可在 GitHub Actions 仓库变量中设置 `SITE_URL`。迁移托管平台或绑定独立域名前，应设置该值并完成对应托管账号与 DNS 配置；本仓库不含账号凭据。

## 内容维护

- 本版以 Lyreniq 源码 `433e983c6526cfc6ec7bbd8560290e08663ab719` 的 README、开发计划 v2.0 和 Windows 发布说明为依据。更新版本信息前，比对软件仓库的发布说明和实际公开发行页。
- 三张产品截图来自 P8 隐藏 WebView2 验收。调音使用内置 A4 测试音，文件分析使用合成 WAV，参考音截图展示其选择和播放界面。
- 当前软件处于 `v0.1.0-rc.1` 候选阶段。公开分发获准且发行页有可公开访问的安装包后，再更新模板和各语言的发布区文案。
- 产品展示参考了 Linear 的主视觉构图和 Ableton Live 的功能浏览方式。[Linear](https://linear.app/) · [Ableton Live](https://www.ableton.com/en/live/)
