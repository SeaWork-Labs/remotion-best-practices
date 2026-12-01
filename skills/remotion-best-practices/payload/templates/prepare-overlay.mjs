import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {parseSrt} from '@remotion/captions';
import {cueFrames} from './timing.mjs';

function ratio(raw, separator) {
  const [n, d] = String(raw).split(separator).map(Number);
  const value = n / d;
  return Number.isFinite(value) && value > 0 ? value : null;
}

function readPicture(file) {
  let info;
  try {
    info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format',
      '-of', 'json', file], {encoding: 'utf8', windowsHide: true}));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('读取片源需要 ffprobe，请安装 FFmpeg 并将其加入 PATH');
    throw new Error('ffprobe 无法读取片源：' + error.message);
  }
  const video = info.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video) throw new Error('片源没有可用的视频轨道');
  const fps = ratio(video.avg_frame_rate, '/') ?? ratio(video.r_frame_rate, '/');
  const timebase = ratio(video.time_base, '/');
  const seconds = Number(video.duration_ts) * timebase || Number(video.duration) || Number(info.format.duration);
  if (!fps || !Number.isFinite(seconds) || seconds <= 0) throw new Error('无法确定片长或帧率，请先核对片源');
  // ffprobe duration strings may round a frame boundary to six decimal places.
  const expected = fps * seconds;
  const frames = Math.abs(expected - Math.round(expected)) < 0.0001 ? Math.round(expected) : Math.ceil(expected);
  const aspect = ratio(video.sample_aspect_ratio, ':') ?? 1;
  let width = Math.max(2, Math.round(video.width * aspect / 2) * 2);
  let height = Math.max(2, Math.round(video.height / 2) * 2);
  const rotation = video.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? video.tags?.rotate ?? 0;
  if (Math.abs(Number(rotation)) % 180 === 90) [width, height] = [height, width];
  return {width, height, fps, frames};
}

function prepare([source, subtitles, destination, ...extra]) {
  if (!source || !subtitles || !destination || extra.length) {
    throw new Error('用法：npm run captions -- public/clip.mp4 subtitles.srt clip-props.json');
  }
  const file = realpathSync(source);
  const clip = path.relative(realpathSync('public'), file);
  if (path.isAbsolute(clip) || clip === '..' || clip.startsWith('..' + path.sep)) {
    throw new Error('请将片源放到当前工程的 public 目录或其子目录中');
  }
  const input = readFileSync(subtitles, 'utf8');
  const {captions} = parseSrt({input, strict: true});
  const cues = captions.map(({startMs, endMs, text}) =>
    ({startMs, endMs, text: text.replace(/<\/?(?:i|b|u)>/gi, '')}));
  const picture = readPicture(file);
  cueFrames(cues, picture.fps, picture.frames);
  const props = {...picture, clip: clip.split(path.sep).join('/'), cues};
  writeFileSync(destination, JSON.stringify(props, null, 2) + '\n', {flag: 'wx'});
  console.log('%s · %dx%d · %s fps · %d 帧 · %d 条字幕',
    destination, picture.width, picture.height, picture.fps, picture.frames, cues.length);
}

try {
  prepare(process.argv.slice(2));
} catch (error) {
  console.error(error.code === 'EEXIST' ? '输出文件已存在，请选择新的 JSON 文件名' : error.message);
  process.exitCode = 1;
}
