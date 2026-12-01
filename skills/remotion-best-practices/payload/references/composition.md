# 逐帧编排与素材

## 把切点写成可验算的帧号

记镜头范围为左闭右开区间 `[from, until)`。在 25 fps 下，第 2 秒切镜就是帧 50，旧镜头最后可见帧为 49。来自秒数的连续切点，先把每个绝对切点换成整数帧，再相减求长度，可避免逐段取整造成漂移。普通剪切按约定取最近帧；字幕按「帧时间达到开始、尚未达到结束」取样，首帧和排他结束帧都用向上取整。

镜头在 `Sequence` 中时，子组件的 `useCurrentFrame()` 从局部 0 开始。需要跨镜头的音乐包络或进度条时，把它放到公共父层。三个镜头长 50、75、40 帧，两个交叠转场长 8、5 帧，则整片 152 帧，最后一帧 151。要让音乐打点落在指定绝对帧上，先算交叠，再排入点。

```jsx
import {Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

function Chapter({title}) {
  const local = useCurrentFrame();
  const {fps} = useVideoConfig();
  const y = interpolate(local, [0, Math.max(1, Math.round(fps * 0.3))], [32, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <h1 style={{margin: 0, transform: 'translateY(' + y + 'px)'}}>{title}</h1>;
}

export function Cut() {
  return <Sequence from={50} durationInFrames={75}><Chapter title="第二章"/></Sequence>;
}
```

固定持续时间的出入场可用 `interpolate` 和钳制边界；有回弹的物体可用 `spring({frame, fps, config})`，透明度、百分比仍需限制在合法范围内。使用 `TransitionSeries` 时，转场长度应能放进相邻镜头，中间镜头还要容纳两边的交叠。对普通硬切使用相邻的 `Sequence` 即可。[Remotion 时序](https://www.remotion.dev/docs/sequence) · [镜头转场](https://www.remotion.dev/docs/transitions/transitionseries)

## 根据输入决定合成规格

保留一份可序列化的 props 作为数据源。用 `calculateMetadata` 同步更新画幅、fps、总帧数和渲染组件收到的数据。长片的素材元数据、字幕解析和文本测量应放到合成准备阶段或缓存中；每帧只计算当前可见状态。预览、静帧和整片渲染传相同的参数文件，特别注意 Studio 中临时编辑过的值。

图表先定基线和单位。用真实数值决定最终柱长，短片可让标签从第一帧就可读。文字入场应在字体加载并确定换行之后进行；中英文混排、长数字、竖屏安全区和最窄画幅要分别看。跨平台要一致时随工程放入有使用权的字体文件并等待字体加载，使用同一种字重做测量和绘制。系统字体只适用于允许各机显示略有差异的场景。[合成元数据](https://www.remotion.dev/docs/calculate-metadata) · [使用字体](https://www.remotion.dev/docs/fonts)

## 按素材处理加载与时间原点

| 素材 | 接入工程 | 容易出错的位置 |
| --- | --- | --- |
| 图片、视频 | 本地文件放到 `public/`，使用 `staticFile` 得到路径。图片用 `Img`，示例的片源使用 `OffthreadVideo`；已有工程沿用本版本支持的媒体组件 | 浏览器打不开本地绝对路径。核对编码、文件名大小写、透明通道与旋转，检查首帧和尾帧 |
| 音频 | 从片源或独立文件取原声。音乐需延后入场时用 `Sequence from`；截取素材开头时调整媒体的裁切点 | 入场帧属于成片，裁切帧属于素材。给旁白留空间，将音量变化写成帧函数。听切点处是否爆音 |
| 字幕 | 用有时间戳的 SRT 或词级数据。将字幕放在与时间戳相同的时钟下，片源截取后同步平移字幕 | 每句保留明确的结束点，否则停顿会残留上一句；局部帧与全局时间混用会让后半段整体错位 |
| GIF、Lottie、3D、地图 | 任务需要时接入工程版本匹配的渲染组件。将素材动画帧、相机或对象姿态映射到当前成片帧 | 浏览器自行播放或动画循环会让随机访问的帧失去同步。地图瓦片和外部资源先检查可用性，再决定是否预制为静态底图 |

React 中的 `Math.random()`、`Date.now()`、CSS 动画、自启图表和计时器都会引入与成片帧无关的状态。需要粒子变化时，对每个粒子用稳定的种子取随机参数，再用当前帧算位移。异步取数据时，优先在 `calculateMetadata` 完成；资源函数支持时传入 `abortSignal`，失败要带素材名抛错。在组件层确需延迟渲染时，成功路径释放等待句柄，失败路径调用 `cancelRender`。[逐帧渲染与闪烁](https://www.remotion.dev/docs/flickering) · [本地素材](https://www.remotion.dev/docs/staticfile)

## 按镜头选择实现

- **片头文字。** 逐字出现时按可见字素切分字符串，含 emoji 或组合字符可用 `Intl.Segmenter`。在完整文案上先测字号和行宽，再按帧揭示字符，使已经出现的文字保持原位。单行标题可使用布局工具的 `fitText`；多行字幕应预留上下安全区，抽查行数最多的一句。[文字测量](https://www.remotion.dev/docs/layout-utils/fit-text)
- **循环插画。** GIF 或动态 WebP 可用 `AnimatedImage`；Lottie JSON 用已安装的 `@remotion/lottie`。把要晚入场的素材放进 `Sequence`，检查其局部第 0 帧、循环交界和退场前一帧。转速按素材时长与目标镜头时长换算。[AnimatedImage](https://www.remotion.dev/docs/animatedimage) · [Lottie](https://www.remotion.dev/docs/lottie/lottie)
- **3D 产品旋转。** 使用工程版本匹配的 `@remotion/three` 与 `ThreeCanvas`，将合成宽高传给画布。若要求两秒转完一周，可在组件中用 `2 * Math.PI * localFrame / (2 * fps)` 计算角度并传给物体；直接跳到半程帧应得到同一侧面。首先用低分辨率抽查材质、灯光和透明背景，再输出全尺寸。[ThreeCanvas](https://www.remotion.dev/docs/three-canvas)
- **地图路线。** 对已投影的静态底图，先将经纬度换算到同一像素坐标系，再用 SVG 路径表示路线。设置 `pathLength={1}`、`strokeDasharray={1}` 与 `strokeDashoffset={1 - progress}`，让路径按帧出现。需要真实瓦片或改投影时，复用用户工程的地图源、署名与授权；做平移和缩放时底图、标记与路线共用同一相机变换。
