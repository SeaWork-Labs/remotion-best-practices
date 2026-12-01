---
name: remotion-best-practices
display_name: Remotion 动效制作与渲染排错
display_name_en: Remotion Animation and Render Troubleshooting
description: 用于用 Remotion 和 React 制作或修改逐帧动画、数据图表、镜头转场，给视频对齐 SRT 字幕，以及排查预览正常但导出闪帧、黑屏、错位或缺音的问题。根据请求交付可编辑组件、带帧号的诊断，或在本地渲染环境中导出 MP4。
description_zh: 用 React 做可编辑的视频动效，给现有片源叠加 SRT 字幕。遇到预览与成片不一致，可定位到具体帧，修复后抽帧对照。
description_en: Build editable animations in React, add timed SRT captions to footage, or trace a preview and export mismatch to the affected frames.
examples_zh:
  - 用 Remotion 把深海蓝 55%、海松绿 30%、日落橙 15% 做成 6 秒的配色条形图，导出 MP4
  - 把采访的 SRT 字幕加到这段竖屏视频上，保留原声，检查两句之间的停顿
  - 这个 Remotion 工程在第 2 秒切镜时闪了一帧黑，帮我定位原因并修好
examples_en:
  - Animate a six-second palette chart in Remotion with 55% ocean blue, 30% pine green and 15% sunset orange. Export an MP4.
  - Add this interview SRT to my portrait clip, keep the original audio and check the pause between cues.
  - My Remotion project flashes black at the two-second cut. Find the cause and fix it.
version: "1.0.2"
author: wb-skills
agent_created: true
---

# Remotion 动效制作与渲染排错

从用户已有的材料开始。收到工程就查看入口、composition ID、实际加载的 props、锁文件与相关镜头。收到片源和字幕就先读片源规格及字幕时间码。用户只问一个 API 或要求审查代码时，给对应写法或带文件位置的发现即可。

| 用户要拿走什么 | 从哪里开始 | 如何确认结果 |
| --- | --- | --- |
| 可编辑的动效或图表视频 | 保留现有 React/TypeScript 结构。无工程时复制[可运行示例](references/starter.md)，替换文案、数据和镜头 | 读取合成信息，渲染起始帧、变化中的帧和末帧。用户要成片时继续导出 |
| 带字幕的原片 | 用[片源和 SRT 入口](references/starter.md)生成参数，或把字幕层接入已有时间轴 | 在第一句出现前后、两句交界和末句后抽帧，核对原声 |
| 转场、素材、文字或音频组件 | 按[逐帧编排与素材](references/composition.md)选对应做法，改动目标组件 | 比较切点前一帧与切点帧，核对整片时长及素材入点 |
| 闪帧、不同步或导出失败 | 复用原入口与参数，按[渲染排错](references/render-check.md)缩短问题区间 | 保留原故障帧号、具体改动和同一位置的复测结果 |

**实现时保留三个值。** 先确认成片帧率、总帧数和用户要看的时间点。把播放位置、动画进度和字幕可见性写成当前帧的函数。合成参数变化后重新计算时长和关键帧位置。素材、字体和字幕时间戳以用户提供的实际文件为准。

**交付跟随用户要的结果。** 修改工程时给入口、composition ID 和改动位置。导出视频时附实际文件、画幅、帧率、时长与音轨检查结果。仅凭一段代码能确定原因时说明依据；缺片源或渲染环境时给出已能验证的部分和具体缺项。普通文生视频、曲库搜索、无片源的分镜策划交给对应的创作流程。
