import React from 'react';
import {AbsoluteFill, Composition, Easing, OffthreadVideo, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {cueFrames, makePages, textAt} from './timing.mjs';

const defaults = {
  title: '海岸配色',
  rows: [
    {label: '深海蓝', value: 55, color: '#20536C'},
    {label: '海松绿', value: 30, color: '#51846F'},
    {label: '日落橙', value: 15, color: '#CB6544'},
  ],
  width: 1280, height: 720, fps: 30, frames: 180, clip: '', cues: [],
};

const typography = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';

function calculateMetadata({props}) {
  const {width, height, fps, frames, rows, clip, cues} = props;
  if (![width, height, frames].every((v) => Number.isSafeInteger(v) && v > 0) ||
      !Number.isFinite(fps) || fps <= 0) throw new Error('画幅、帧数和帧率须为正值，画幅和帧数须为整数');
  if (width % 2 || height % 2) throw new Error('H.264 示例的画幅宽高须为偶数');
  if (!clip) {
    if (typeof props.title !== 'string' || !props.title.trim()) throw new Error('请填写图表标题');
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 6) throw new Error('图表支持 1 至 6 行');
    for (const row of rows) {
      if (typeof row?.label !== 'string' || !row.label.trim() || !Number.isFinite(row.value) ||
          row.value < 0 || row.value > 100 || !/^#[0-9a-f]{6}$/i.test(row.color)) {
        throw new Error('每行需要名称、0 至 100 的百分比和六位十六进制颜色');
      }
    }
  }
  const pages = makePages(cueFrames(cues, fps, frames));
  return {width, height, fps, durationInFrames: frames, props: {...props, pages}};
}

function Palette({title, rows}) {
  const frame = useCurrentFrame();
  const {width, height, fps, durationInFrames} = useVideoConfig();
  const unit = Math.min(width, height) / 9;
  const rowSize = Math.min(unit * 0.71, height * 0.45 / rows.length);
  const reveal = Math.max(1, Math.min(fps * 1.15, (durationInFrames - 1) * 0.72));
  return (
    <AbsoluteFill style={{background: '#F5F1E7', color: '#173745', fontFamily: typography,
      justifyContent: 'center', padding: '0 9%'}}>
      <div style={{fontSize: unit * 0.28, letterSpacing: '0.16em', color: '#48666C'}}>色彩比例 / %</div>
      <div style={{fontSize: unit * 0.98, fontWeight: 750, lineHeight: 1.2, margin: unit * 0.14 + 'px 0 ' + unit * 0.48 + 'px'}}>{title}</div>
      {rows.map((row, index) => {
        const delay = (index / rows.length) * reveal * 0.35;
        const progress = durationInFrames === 1 ? 1 : interpolate(frame,
          [delay, delay + reveal * 0.65], [0, 1],
          {easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return <div key={index} style={{display: 'grid', alignItems: 'center', height: rowSize,
          gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 4fr) minmax(0, 0.7fr)', gap: unit * 0.22,
          fontSize: rowSize * 0.48}}>
          <span>{row.label}</span>
          <div style={{background: '#DADDD3', height: rowSize * 0.38}}>
            <div style={{background: row.color, height: '100%', width: row.value * progress + '%'}}/>
          </div>
          <span style={{textAlign: 'right', fontVariantNumeric: 'tabular-nums'}}>{row.value}%</span>
        </div>;
      })}
    </AbsoluteFill>
  );
}

function Subtitle({pages}) {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const text = textAt(pages, frame);
  if (!text) return null;
  return <AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: height * 0.065}}>
    <div style={{maxWidth: '86%', whiteSpace: 'pre-line', overflowWrap: 'anywhere', textAlign: 'center',
      fontFamily: typography, fontSize: Math.min(width * 0.052, height * 0.051), fontWeight: 600,
      padding: '0.18em 0.65em', lineHeight: 1.32, color: 'white', background: 'rgba(11, 25, 32, 0.88)'}}>{text}</div>
  </AbsoluteFill>;
}

function Film({clip, title, rows, pages}) {
  return <AbsoluteFill style={{background: '#101B20'}}>
    {clip ? <OffthreadVideo src={staticFile(clip)} style={{width: '100%', height: '100%', objectFit: 'contain'}}/> :
      <Palette title={title} rows={rows}/>}
    <Subtitle pages={pages}/>
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="FrameStudy" component={Film} defaultProps={defaults}
    width={defaults.width} height={defaults.height} fps={defaults.fps}
    durationInFrames={defaults.frames} calculateMetadata={calculateMetadata}/>;
}
registerRoot(Root);
