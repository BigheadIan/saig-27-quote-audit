# #27 实用版候选（2026-12-18）

来源：小 mini 提供的 saig27-practical-20261218 候选包。此目录用于保存候选，不替换仓库中的早期版本。

本机仅以一组虚构数据有限核验：面积、数量、单价、税额、合计和中文大写计算；分别注入尺寸、单价、漏项、原税额和大写错误；测试了本机保存、恢复及 JSON、CSV、HTML 导出。结果不等于正式验收，也不代表所有边界条件或部署环境均已验证。

当前工具使用手填的单一全单税率；税率须根据实际业务、纳税人身份、发票和生效时间人工核实。候选包说明不支持混合税率、Excel/CSV 导入或多人协作。

本目录现对应 `saig27-saig-release-20261218-r1`，已发布到下列独立虚拟主机路径；正式提交与导师现场验收仍未完成。不要上传历史报价、凭证或私人日志。

## 文件与操作

`app/index.html` 是实用版候选入口；`demo/index.html` 是独立演示入口，`demo/original/index.html` 为演示引用的旧工具。下载整个目录后可用浏览器打开。

手填价目、点位及适用税率，生成报价后填入原报价值，检查差异和未比对项。重新生成会清除原填值，操作前请先保存。

可在当前浏览器保存、恢复，也可导出 JSON 备份并恢复，或导出 CSV、HTML。备份不是多设备同步，请妥善保管。

仓库根目录的一页说明、演示指南与五张截图对应早期演示，不应视为实用版全部功能或正式验收证据。

## 当前发布与源码

- 实用版：https://saig.timux.cn/jiangan-fengniao/material-quote-audit/app/
- 演示版：https://saig.timux.cn/jiangan-fengniao/material-quote-audit/demo/
- 五个源码文件：`src/core.js`、`src/model.js`、`src/ui.js`、`src/page.html`、`src/style.css`。
- 构建与版本核对见 [BUILD.md](BUILD.md)。只需已有 Python 3，无需安装依赖。
- 旧实用版保留在 `versions/before-saig-r1/app/index.html`；仓库其他早期版本和 DEMO 未修改。

本次实用版仅调整本机存储键为发单方／服务独立命名空间。它防止误覆盖，不是同源应用之间的安全边界。旧域名、旧键的草稿不会自动迁移，可通过 JSON 备份导入。
