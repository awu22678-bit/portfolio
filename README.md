# 武安达 · 开发作品集

面向 AI 应用研发和嵌入式开发岗位的个人作品集。页面收录 8 项项目与实践，展示个人分工、实验结果和真机演示。

**[打开在线作品集](https://awu22678-bit.github.io/portfolio/)** · [浏览全部项目](https://awu22678-bit.github.io/portfolio/#projects)

## 代表项目

| 项目 | 我的工作与结果 | 查看 |
| --- | --- | --- |
| **LLM-Trace** | 独立构建 500 条自然语言查询评测集。完整提示方案将首轮规则通过率从 78.8% 提升到 91.0%。参与 20 个合成场景的路径归因评测，ISPEC 2026 第一作者。 | [评测与项目说明](https://awu22678-bit.github.io/portfolio/#trace) · [论文](https://doi.org/10.1007/978-981-92-7531-1_19) |
| **OpenClaw × STM32** | 独立完成微信 Agent 的 Skill、Python 串口网关与 STM32 真机联调，支持 5 种控制动作并回读温湿度与转速。课程演示的端到端响应从约 18 秒缩短到 8 秒以内。 | [项目说明](https://awu22678-bit.github.io/portfolio/#fan) · [项目源码](https://github.com/awu22678-bit/openclaw-stm32-smart-fan) |
| **南天门·天宫秘境** | 独立开发包含导览、民宿、文创商城和知识问答的微信小程序，用 Dify 接入企业资料做 RAG，并交叉核对多模型回答。团队获挑战杯北京市一等奖。 | [项目说明与录屏](https://awu22678-bit.github.io/portfolio/#nantianmen) |

在交互区可以模拟风扇指令与串口故障、按难度比较查询评测结果，也可以输入景区问题，观察路线样例和本地 FAQ 的匹配过程。 [打开交互区](https://awu22678-bit.github.io/portfolio/#lab)

## 本地打开

下载并解压仓库 ZIP，双击 `index.html` 即可打开。页面交互与随附录屏可以离线使用。论文及其他 GitHub 仓库链接需要联网。

| 文件 | 内容 |
| --- | --- |
| [index.html](index.html) · [style.css](style.css) | 页面结构与电脑、手机布局 |
| [portfolio.js](portfolio.js) | 风扇模拟、评测可视化、轨迹与纠错实验、视频播放 |
| [knowledge.js](knowledge.js) | 小程序离线检索样例及匹配逻辑 |
| [assets/](assets/) | 小程序截图与两段脱敏录屏 |
