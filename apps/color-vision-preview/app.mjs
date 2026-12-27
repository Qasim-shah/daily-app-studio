import { bitmapBlob, openRaster } from './common.mjs';

const modes = {
  protanopia: { label: 'Protanopia', matrix: [
    [.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]
  ] },
  deuteranopia: { label: 'Deuteranopia', matrix: [
    [.367322, .860646, -.227968], [.280085, .672501, .047413], [-.011820, .042940, .968881]
  ] },
  tritanopia: { label: 'Tritanopia', matrix: [
    [1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .303900]
  ] }
};

const linear = Float64Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
});

function toSrgb(value) {
  const clamped = Math.min(Math.max(value, 0), 1);
  return 255 * (clamped <= .0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - .055);
}

export function simulate(pixels, matrix) {
  for (let i = 0; i < pixels.length; i += 4) {
    const r = linear[pixels[i]], g = linear[pixels[i + 1]], b = linear[pixels[i + 2]];
    for (let channel = 0; channel < 3; channel++) {
      const [m0, m1, m2] = matrix[channel];
      pixels[i + channel] = toSrgb(r * m0 + g * m1 + b * m2);
    }
  }
}

export async function solve({ files, mode, backdrop }) {
  if (files.length !== 1) throw new Error('Choose one mockup or graphic.');
  const selected = Object.hasOwn(modes, mode) ? modes[mode] : null;
  if (!selected) throw new Error('Choose a simulation.');
  const raster = await openRaster(files[0]);
  const scale = Math.min(1, 760 / Math.max(raster.width, raster.height));
  const width = Math.max(1, Math.round(raster.width * scale));
  const height = Math.max(1, Math.round(raster.height * scale));
  const panelWidth = Math.max(width, 140);
  const gutter = 14, labelHeight = 29;
  const output = document.createElement('canvas');
  output.width = panelWidth * 2 + gutter;
  output.height = height + labelHeight;
  const context = output.getContext('2d', { willReadFrequently: true });

  context.fillStyle = backdrop === 'dark' ? '#282b2d' : '#ffffff';
  context.fillRect(0, 0, output.width, output.height);
  const x = Math.floor((panelWidth - width) / 2);
  context.drawImage(raster, x, labelHeight, width, height);
  raster.close();

  const modified = context.getImageData(x, labelHeight, width, height);
  const original = modified.data.slice();
  simulate(modified.data, selected.matrix);
  let changed=0;
  for(let i=0;i<original.length;i+=4) {
    if(original[i]!==modified.data[i] || original[i+1]!==modified.data[i+1] || original[i+2]!==modified.data[i+2]) changed++;
  }
  context.putImageData(modified, panelWidth + gutter + x, labelHeight);
  context.fillStyle = '#152f25';
  context.fillRect(0, 0, output.width, labelHeight);
  context.fillStyle = '#ffffff';
  context.font = 'bold 15px system-ui';
  context.textBaseline = 'middle';
  context.fillText('Original', 8, labelHeight / 2);
  context.fillText(selected.label, panelWidth + gutter + 8, labelHeight / 2);
  const blob = await bitmapBlob(output);
  return {
    summary: selected.label + ' comparison ready',
    note: 'The simulation approximates a full-severity color vision deficiency using the Machado model. Compare labels and shapes as well as colors.',
    columns: ['Compared pixels','RGB changed','Share changed'],
    rows: [[width*height,changed,(100*changed/(width*height)).toFixed(1)+'%']],
    image: { blob, alt: 'Original graphic beside the ' + selected.label.toLowerCase() + ' simulation' },
    artifact: { extension: 'png', body: blob, type: 'image/png' }
  };
}

export const app = {
  slug: 'color-vision-preview', title: 'Color Vision Preview', theme: 'green', layout: 'wide', action: 'Compare colors',
  description: 'Check how colors in an uploaded mockup differ when viewed through a color vision simulation.',
  fields: [
    { id: 'files', label: 'Mockup image', kind: 'files', wide: true, types: 'image/png,image/jpeg,image/webp',
      help: 'Choose one PNG, JPEG, or WebP file up to 12 MiB.' },
    { id: 'mode', label: 'Simulation', initial: 'deuteranopia', options: Object.entries(modes).map(([key, { label }]) => [key, label]) },
    { id: 'backdrop', label: 'Background for transparent pixels', initial: 'light',
      options: [['light', 'White'], ['dark', 'Dark gray']] }
  ],
  sample: { mode: 'deuteranopia', backdrop: 'light',
    files: [['status-board.png', { base64: 'iVBORw0KGgoAAAANSUhEUgAAALQAAAB4CAIAAADUhU+qAAABhElEQVR4nO3SsYlCURRFUcswGbQFWxgwsQ0bsyQTmzAQpoNpwI3CD97Tv2AXcLlnbe6PP+lpm+EXaNrgUAaHMjiUwaEMDmVwKHuBY3c46YuDQxkcyuBQBocyOJTBoQwOZXAog0MZHMrgUAaHMjiUwaEMDmVwKINDGRzK4FC2CIfWHBzK4FAGhzI4lMGhDA5lcCiDQxkcyuBQBocyOJS9i+O6P87Q8H+tKjiUwaEMDmVwKINDGRzK4FAGhzI4lMGhDA5lcCj7Bhzby+8MDd8SDjjggGOC4IADDjjggAMOOOCAAw445gwOOOCAAw444IADjs/H8XO+zRAccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwwAEHHHDAAQcccMABBxxwjGYBx3gZcIwPDjjggAMOOOAYHhxwwAEHHHDAAQcccMABBxxwwAEHHHDAsQiHVhgcyuBQBocyOJTBoQwOZXAog0MZHMrgUAaHsn8jPoNeuZO0fAAAAABJRU5ErkJggg==', type: 'image/png' }]] },
  solve
};
