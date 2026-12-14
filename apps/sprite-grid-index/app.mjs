import { bitmapBlob, openRaster } from './common.mjs';

export function frameIndex(width, height, options) {
  const { cellWidth, cellHeight, left, top, gapX, gapY } =
    Object.fromEntries(Object.entries(options).map(([key, value]) => [key, Number(value)]));
  if (![cellWidth, cellHeight, left, top, gapX, gapY].every(Number.isInteger) ||
      cellWidth < 1 || cellHeight < 1 || Math.min(left, top, gapX, gapY) < 0) {
    throw new Error('Use whole pixels, positive frame dimensions, and nonnegative gaps and offsets.');
  }
  const columns = Math.floor((width - left + gapX) / (cellWidth + gapX));
  const rows = Math.floor((height - top + gapY) / (cellHeight + gapY));
  const count = columns * rows;
  if (columns < 1 || rows < 1 || count > 1000) throw new Error('The grid must fit 1 to 1,000 complete frames in the image.');
  const digits = Math.max(2, String(count).length);
  const frames = Object.fromEntries(Array.from({ length: count }, (_, index) => [
    'frame-' + String(index + 1).padStart(digits, '0'),
    {
      frame: {
        x: left + index % columns * (cellWidth + gapX),
        y: top + Math.floor(index / columns) * (cellHeight + gapY),
        w: cellWidth,
        h: cellHeight
      },
      rotated: false,
      trimmed: false,
      sourceSize: { w: cellWidth, h: cellHeight },
      spriteSourceSize: { x: 0, y: 0, w: cellWidth, h: cellHeight }
    }
  ]));
  return { frames, columns, rows };
}

export async function solve({ files, ...options }) {
  if (files.length !== 1) throw new Error('Choose one sprite sheet.');
  const raster = await openRaster(files[0]);
  const { width, height } = raster;
  let atlas, canvas;
  try {
    atlas = frameIndex(width, height, options);
    const scale = Math.min(1, 780 / Math.max(width, height));
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#263337';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(raster, 0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 11px monospace';
    ctx.textBaseline = 'top';
    for (const [name, { frame }] of Object.entries(atlas.frames)) {
      const x = frame.x * scale, y = frame.y * scale, w = frame.w * scale, h = frame.h * scale;
      ctx.strokeStyle = '#17232c';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
      ctx.strokeStyle = '#f7ff81';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
      if (w >= 28 && h >= 16) {
        const id = name.slice(6);
        ctx.fillStyle = '#17232c';
        ctx.fillRect(x + 2, y + 2, 9 + id.length * 7, 15);
        ctx.fillStyle = '#fff';
        ctx.fillText(id, x + 5, y + 4);
      }
    }
  } finally {
    raster.close();
  }
  const entries = Object.entries(atlas.frames);
  const finalFrame = entries.at(-1)[1].frame;
  const overflowX = width - finalFrame.x - finalFrame.w;
  const overflowY = height - finalFrame.y - finalFrame.h;
  return {
    summary: entries.length + (entries.length === 1 ? ' frame · ' : ' frames · ') + atlas.columns + ' columns × ' + atlas.rows + ' rows',
    note: 'Space after the last frame: ' + overflowX + ' px right, ' + overflowY + ' px below. Use the JSON atlas with your original image.',
    image: { blob: await bitmapBlob(canvas), alt: 'Sprite sheet with numbered source frame rectangles' },
    columns: ['Frame', 'X', 'Y', 'Width', 'Height'],
    rows: entries.map(([name, { frame: { x, y, w, h } }]) => [name, x, y, w, h]),
    artifact: { extension: 'json', body: JSON.stringify({
      frames: atlas.frames,
      meta: { image: files[0].name, size: { w: width, h: height }, scale: '1' }
    }, null, 2) + '\n', type: 'application/json' }
  };
}

export const app = {
  slug: 'sprite-grid-index', title: 'Sprite Grid Index', theme: 'ink', layout: 'wide', action: 'Map sprite frames',
  description: 'Overlay frame boundaries on a sprite sheet and export a JSON texture atlas for a uniform grid.',
  fields: [
    { id: 'files', label: 'Sprite sheet image', kind: 'files', types: 'image/png,image/jpeg,image/webp', wide: true },
    { id: 'cellWidth', label: 'Frame width (px)', kind: 'number', initial: '32' },
    { id: 'cellHeight', label: 'Frame height (px)', kind: 'number', initial: '32' },
    { id: 'left', label: 'Left offset (px)', kind: 'number', initial: '0' },
    { id: 'top', label: 'Top offset (px)', kind: 'number', initial: '0' },
    { id: 'gapX', label: 'Horizontal gap (px)', kind: 'number', initial: '0' },
    { id: 'gapY', label: 'Vertical gap (px)', kind: 'number', initial: '0' }
  ],
  sample: { cellWidth: '46', cellHeight: '46', left: '4', top: '4', gapX: '4', gapY: '4',
    files: [['grid-sample.png', { base64: 'iVBORw0KGgoAAAANSUhEUgAAAJoAAABoCAIAAACGx35SAAAC1klEQVR4nO3cMa5OYRSFYYPRKSmU1MzDAOh0otIZgClIDIBZKJRGIGagJXH23Xut79z/yzpvslrynv00Nzl/zoOHj56wmD24eQFbODijBmfU/uF8+uzFJqNKq4IzqgrOqCo4o6rgjKqCM6oKzqgqOKOq4IyqgjOqCs6oKjijqnTOX9+eH22Twz3+8ulom3C+//z7aPfHWUCuQjUPV0A6qAs5C8gpqsXZtDRFncM1LQXRVZxNy6aozjmydETlw40sp6JLOEeWHVGRU7CURbXDCZYjUZ9TsLxTVOGULTVR4XCyZV/U5JQta1E4r81pWgqi08OZlk1Rh9O0LEThhBNOOOGEE0444YQTTjjhhHMrTl90+vDC4c62NDl90U4VnJfkdESFJ9cOd6qlz+mINqt433nV952CqPzMzuFOslzFORUdVfFboRtw9kWnVRXnq9fvihWQ9T/87/qH6/+fBeQNq/5eAalV6Zxrd/bhLlIFZ1QVv4KPqoIzqgrOqCo4o6rgjKqCM6oKzqgqOKOq4Iyq4gOoUYMzanBGDc6o8adQVBWcUVVwRlXBGVUFZ1QVnFFVcEZVwRlVBWdUFZxRVXBGVcEZVaVzfn/z8WibHO7rj7dH24Tz54eXR7s/zgJyFap5uALSQV3IWUBOUS3OpqUp6hyuaSmIruJsWjZFdc6RpSMqH25kORVdwjmy7IiKnIKlLKodTrAcifqcguWdogqnbKmJCoeTLfuiJqdsWYvCeW1O01IQnR7OtGyKOpymZSEKJ5xwwgknnHDCCSeccMIJJ5xbcfqi04cXDne2pcnpi3aq4LwkpyMqPLl2uFMtfU5HtFnF+86rvu8UROVndg53kuUqzqnoqIrfCt2Asy86rdK/Z1tAbvLl2AJyk+/ZFpDrv2e7ySd3qYLzolX8Cj6qCs6oKjijquCMqoIzqgrOqCo4o6rgjKqCM6qKD6BGDc6owRk1OKP2B6d7IpREjznEAAAAAElFTkSuQmCC', type: 'image/png' }]] },
  solve
};
