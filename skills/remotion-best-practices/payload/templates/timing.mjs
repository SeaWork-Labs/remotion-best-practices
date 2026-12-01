// Fractional frame rates can place an exact boundary one floating-point step above an integer.
function firstFrameAt(ms, fps) {
  const frame = ms * fps / 1000;
  const nearest = Math.round(frame);
  const tolerance = 2 * Number.EPSILON * Math.max(1, frame);
  return Math.abs(nearest - frame) <= tolerance ? nearest : Math.ceil(frame);
}

// A caption is visible at each sampled frame whose timestamp is in [startMs, endMs).
export function cueFrames(cues, fps, total) {
  if (!Array.isArray(cues)) throw new Error('cues 应为字幕列表');
  return cues.map(({startMs, endMs, text}, index) => {
    const label = '第 ' + (index + 1) + ' 条字幕';
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs < 0 || endMs <= startMs) {
      throw new Error(label + '的起止时间无效');
    }
    if (typeof text !== 'string' || !text.trim()) throw new Error(label + '缺少文字');
    const from = firstFrameAt(startMs, fps);
    const until = firstFrameAt(endMs, fps);
    if (until > total) throw new Error(label + '超出成片范围，请核对字幕与片源');
    if (until <= from) throw new Error(label + '在当前帧率下没有可显示的帧');
    return {from, until, text};
  });
}

// Keep simultaneous speakers in SRT order. Only rebuild the text when a cue changes.
export function makePages(spans) {
  const events = new Map();
  function add(frame, change) {
    if (!events.has(frame)) events.set(frame, []);
    events.get(frame).push(change);
  }
  spans.forEach(({from, until}, index) => {
    add(from, {index, visible: true});
    add(until, {index, visible: false});
  });

  const active = new Set();
  return Array.from(events.keys()).sort((a, b) => a - b).map((frame) => {
    for (const {index, visible} of events.get(frame)) {
      if (visible) active.add(index);
      else active.delete(index);
    }
    const text = Array.from(active).sort((a, b) => a - b).map((i) => spans[i].text).join('\n');
    return {frame, text};
  });
}

export function textAt(pages, frame) {
  let left = 0;
  let right = pages.length;
  while (left < right) {
    const mid = Math.floor((left + right) / 2);
    if (pages[mid].frame <= frame) left = mid + 1;
    else right = mid;
  }
  return left === 0 ? '' : pages[left - 1].text;
}
