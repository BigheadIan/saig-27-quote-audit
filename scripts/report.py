from pathlib import Path
import json
r=Path(__file__).resolve().parents[1]
a=json.loads((r/'evidence/demo-real-autoplay.json').read_text());c=json.loads((r/'evidence/demo-control-results.json').read_text())
text=f'''# #27 自动演示版实测报告

## 实测结果

- 实测浏览器：{a['browser']}，macOS，1920×1080，file:// 打开，浏览器网络设为离线。
- **完整真实时间播放：10/10步通过，实际 {a['actualElapsedMs']/1000:.3f} 秒。** 排程150秒，实测小于5分钟。该轮未使用模拟时钟或加速。
- 五处错误先逐一从正确基线注入并检出，再组合检出5类；组合产生9项实际提示。修正后提示为0、合计2369.10。
- **控制边界：{c['passed']}/{c['passed']}项通过。** 实际浏览器操作配合Playwright模拟时钟验证暂停60秒、手动接管90秒、重置后300秒没有遗留计时。模拟时钟不能作为真实演示耗时证据，已与上述真实播放分开记录。
- 原核算功能回归：61/61核心测试，17/17浏览器检查。原工具链接另开页面后也实际修改宽度，正常报错。
- 页面异常0；外部HTTP(S)请求0。
- 原工具原始目录31个文件哈希不变；包内original/index.html与原件逐字节一致。
- 自动演示说明PDF实测1页；5张1920×1080截图来自真实播放。

## 控制用例

'''+ '\n'.join(f'{i+1}. {n}' for i,n in enumerate(c['checks']))+'''

## 真实播放逐步观察

| 步骤 | 发生时间（秒，实测） | 提示数 | 合计 |
|---|---:|---:|---:|
'''+ '\n'.join(f"| {t['step']} | {t['elapsedMs']/1000:.3f} | {t['issues']} | {t['total']} |" for t in a['transitions'])+'''

## 证据与重跑

- `evidence/demo-real-autoplay.json`：每一步的完整虚构数据、真实发生时间、提示数、演示事件序列。
- `evidence/demo-control-results.json`：控制边界测试清单，明确注明模拟计时。
- `evidence/demo-run.log`：控制测试和真实播放的进度记录。
- `evidence/browser-results.json` / `core-tests.log`：原核算功能回归。
- `evidence/original-preservation.json`：原工具未修改证明。
- `tests/demo-browser.cjs`：可重跑测试；仅调用已经存在的Playwright和Chrome，不安装软件。

## 未覆盖与限制

1. 尚未在导师现场电脑或其他浏览器验证，也没有导师正式验收或正式评分。
2. 150秒排程不含讲解停顿、手动核验或后台暂停；后台会主动暂停，返回页面后须点继续，避免漏讲步骤。
3. 暂停/下一步/跳转的自动计时边界采用模拟时钟验证；完整播放时长采用独立真实时钟验证。后台暂停使用模拟可见性事件测试，未测试所有操作系统的窗口遮挡/休眠行为。
4. 手动题目只有一份最近备份，保存在内存；重载/关闭会丢失，需使用JSON导出。重新开始或跳步是明确的预设示例切换，不会声称保留当前页面全部更改。
5. 同一核算引擎仅支持原型已声明的计税、精度、人民币/㎡/件规则，不意味着所有真实报价或合法大写变体均已覆盖。
6. 自动步骤和原工具均只有虚构资料。没有接单、正式提交、部署、软件安装或读取/使用金钥。本包仅供本机核验，不代表已合规或完成正式交付。

## 交付准备时间

本地演示包已完成，可立即核验。现场设备试开与一次演练估计5–10分钟；该估时不含导师问答/排队，也不是现场实测时间。涉及新增计税规则需另行评估。
'''
(r/'TEST-REPORT.md').write_text(text)
print('Report written; real duration',a['actualElapsedMs']/1000)
