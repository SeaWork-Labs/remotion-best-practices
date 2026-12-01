# 从示例到可编辑成片

把技能包内的 `templates/` 整个目录复制到用户项目中的新目录，在副本的 [package.json](../templates/package.json) 所在位置执行命令。渲染入口为 [index.jsx](../templates/index.jsx)，合成名为 `FrameStudy`。已有 Remotion 工程可单独移入 `Palette` 或 `Subtitle` 组件及其使用的[时间计算](../templates/timing.mjs)，保留原工程的注册入口、包管理器与 Remotion 版本。

示例使用 Node.js 22 或 24、npm 和锁定的 Remotion 4.0.544。首次安装依赖、首次获取渲染浏览器可能需要网络。已有兼容的 Chrome 时，可在渲染或抽帧命令末尾传 `--browser-executable="浏览器完整路径"`。给片源加字幕的预处理还需要 PATH 中的 ffprobe。

## 运行第一条动效

```sh
npm ci
npm run inspect
npm run still -- out/proof.png --frame=24
npm run render -- out/palette.mp4
```

默认成片为 1280×720、30 fps、180 帧的配色比例图，无音轨。要实时预览，运行 `npm run studio`。将下例保存成 UTF-8 的 `chart.json`，执行 `npm run render -- out/materials.mp4 --props=chart.json` 即可更换为 4 秒竖屏。参数接受 1 至 6 行，条宽的基准始终为 100%。更长文案需按成片尺寸检查换行。

```json
{
  "title": "封面用色",
  "width": 720, "height": 1280, "fps": 25, "frames": 100,
  "rows": [
    {"label": "墨绿", "value": 70, "color": "#31584C"},
    {"label": "陶红", "value": 30, "color": "#BA5940"}
  ]
}
```

## 把字幕烧录到已有视频

在副本中新建 `public/`，将片源放入其中。下面的 `public/interview.mp4` 和 `interview.srt` 代表用户文件，路径带空格时请加引号。用自带示例试跑时，把上一步生成的 `out/palette.mp4` 复制为 `public/interview.mp4`，将第一条命令中的 `interview.srt` 换为与 package.json 同目录的 [palette.srt](../templates/palette.srt)。

```sh
npm run captions -- public/interview.mp4 interview.srt interview.json
npm run still -- out/cue.png --props=interview.json --frame=24
npm run render -- out/interview-captioned.mp4 --props=interview.json
```

[字幕预处理](../templates/prepare-overlay.mjs)用 ffprobe 读取视频轨的显示尺寸、平均帧率与片长，按画面时长生成恒帧率输出参数。会处理常见的 90° 旋转和非方形像素，画幅对齐到 H.264 所需的偶数像素。对可变帧率、含多条音轨或音画长短不一的素材，先确认交付帧率与需要的声轨，抽查片头、片中、片尾的声画同步。示例使用播放器默认音轨。需要保留多个独立声轨时应单独混流核验。

字幕输入为 UTF-8 编号 SRT，时间原点为片源开头。常见的粗体、斜体和下划线标签转为纯文本；原有换行、空档及同时发言的字幕均保留。输出 JSON 使用新文件名，脚本会报告错误块、片尾越界或短到没有采样帧的字幕。根据原字幕和片源修正时间，再生成参数。抽帧示例中的 24 要替换为确实存在且覆盖目标字幕的帧。

`clip` 表示相对于 `public/` 的原片路径。提供它后，画面切换为原片，字幕叠在其上；没有原声的片源会输出静音视频。修改字体或字幕位置时，编辑 `Subtitle`。要做逐词高亮，需要用户的词级时间戳或另行完成对齐；普通句级 SRT 只能准确标注整句的时间。
