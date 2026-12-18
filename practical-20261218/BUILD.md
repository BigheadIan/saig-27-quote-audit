# 构建与核对

当前版本：`saig27-saig-release-20261218-r1`。

从仓库根目录运行（仅 Python 3 标准库，不联网、不安装）：

```sh
python3 practical-20261218/build.py
python3 practical-20261218/build.py --check
```

`--check` 只在内存重建并比较字节，不改文件。构建仅生成 `app/index.html`，不改 DEMO、旧版、服务器或 DNS。浏览器可直接打开该 HTML。

## 文件职责

- `src/core.js`：精确金额计算、税额、大写及差异规则。
- `src/model.js`：数据格式、依据、存储、备份和导出。
- `src/ui.js`：表格与用户操作。
- `src/page.html`：页面模板和脚本插入点。
- `src/style.css`：样式。
- `SOURCE-MANIFEST.json`：源文件、构建脚本及 HTML 的 SHA256。

当前实用版 HTML SHA256：`bc7c4fa66f519910b4c342c9ae55a7c57c5a67cbc4657d11d2c942eb341f6e69`。
旧版 HTML SHA256：`3ffdb49282a9d90c33a6fe2b2720fcb99477e506a4e7d8e16ea2d363055269f5`，保留于 `versions/before-saig-r1/app/index.html`。

本次从原候选到发布版的应用改动只有存储键：`saig:jiangan-fengniao:material-quote-audit:v1:draft`。JSON 备份格式仍为 v1；不自动读取或清空旧键。不同路径仍共享同一 origin 的存储权限。

本地发布候选已通过 121 项核心测试、40 项界面检查和10项拟议路由／响应头检查。测试证据单独保留，不把日志、服务器配置、证书、凭据或真实报价提交到本仓库。这些检查不等于正式验收。

本次源码整理与构建核对由小 mini 完成；需求及发布授权来自用户。未提交比赛表单。
