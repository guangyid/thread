import { mountInlineAssetViewer } from './inline-asset-viewer.js?v=20260528-camview1';
import { getViewerPreset } from './ik-viewer-presets.js?v=20260528-camview1';

const IK_COLUMNS = [
  { key: 'inputFrame', label: 'Input RGB' },
  { key: 'targetFrame', label: 'Target RGB' },
  { key: 'predMask', label: 'Direct MANO' },
  { key: 'singleIk', label: 'Ours-PC (Single)' },
  { key: 'refinedIk', label: 'Ours-PC (Refine)' },
  { key: 'manoFit', label: 'PC-Fitting (Iter)' },
  { key: 'gtMask', label: 'GT HOI' },
];

const IK_ROWS = [
  {
    label: 'Mixer Sequence',
    folder: './assets/ik/00324_s01__mixer_grab_01_f00181_f00213',
    files: {
      inputFrame: '00181.jpg',
      targetFrame: '00213.jpg',
      manoFit: 'fit_mano.glb',
      singleIk: 'ik_single.glb',
      refinedIk: 'ik_refine.glb',
      predMask: 'wofront_mano_mask_pred.obj',
      gtMask: 'wofront_mano_mask_gt.obj',
    },
    previews: {
      inputFrame: '00181.jpg',
      targetFrame: '00213.jpg',
      manoFit: 'hand-1-mano.png',
      singleIk: 'hand-1-single.png',
      refinedIk: 'hand-1-refine.png',
      predMask: 'hand-1-pred.png',
      gtMask: 'hand-1-gt.png',
    },
  },
  {
    label: 'Ketchup Sequence',
    folder: './assets/ik/01591_s10__ketchup_grab_01_f00130_f00162',
    files: {
      inputFrame: '00130.jpg',
      targetFrame: '00162.jpg',
      manoFit: 'fit_mano.glb',
      singleIk: 'ik_single.glb',
      refinedIk: 'ik_refine.glb',
      predMask: 'wofront_mano_mask_pred.obj',
      gtMask: 'wofront_mano_mask_gt.obj',
    },
    previews: {
      inputFrame: '00130.jpg',
      targetFrame: '00162.jpg',
      manoFit: 'hand-2-mano.png',
      singleIk: 'hand-2-single.png',
      refinedIk: 'hand-2-refine.png',
      predMask: 'hand-2-pred.png',
      gtMask: 'hand-2-gt.png',
    },
  },
];

function assetUrl(row, fileName) {
  return `${row.folder}/${fileName}`;
}

function createHeaderCell(column) {
  const th = document.createElement('th');
  const title = document.createElement('span');
  title.className = 'ik-header-title';
  title.textContent = column.label;
  th.appendChild(title);
  return th;
}

function createCellContent(row, column) {
  const fileName = row.files[column.key];
  const previewName = row.previews[column.key];
  const fileUrl = assetUrl(row, fileName);
  const previewUrl = assetUrl(row, previewName);
  const lowerFileName = fileName.toLowerCase();
  const is3dAsset = lowerFileName.endsWith('.obj') || lowerFileName.endsWith('.glb');
  const preset = getViewerPreset(row.label, column.key);

  const wrapper = document.createElement('div');
  wrapper.className = 'ik-cell-content';

  const shell = document.createElement('div');
  shell.className = 'ik-media-shell';

  if (is3dAsset) {
    const viewer = document.createElement('div');
    viewer.className = 'ik-inline-viewer-host ik-interactive-media';
    shell.appendChild(viewer);
    mountInlineAssetViewer(viewer, fileUrl, `${row.label} ${column.label}`, preset);
  } else {
    const img = document.createElement('img');
    img.src = previewUrl;
    img.alt = `${row.label} ${column.label}`;
    shell.appendChild(img);
  }

  wrapper.appendChild(shell);
  return wrapper;
}

function enableDragScroll(container) {
  let isPointerDown = false;
  let startX = 0;
  let startScrollLeft = 0;

  container.addEventListener('mousedown', (event) => {
    if (event.target.closest('.ik-interactive-media')) {
      return;
    }
    isPointerDown = true;
    startX = event.pageX;
    startScrollLeft = container.scrollLeft;
  });

  container.addEventListener('mouseleave', () => {
    isPointerDown = false;
  });

  container.addEventListener('mouseup', () => {
    isPointerDown = false;
  });

  container.addEventListener('mousemove', (event) => {
    if (!isPointerDown) {
      return;
    }
    if (event.target.closest('.ik-interactive-media')) {
      return;
    }
    const delta = event.pageX - startX;
    container.scrollLeft = startScrollLeft - delta;
  });
}

function renderIkTable(rootId, columns, rows) {
  const root = document.getElementById(rootId);
  if (!root) {
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'ik-table-wrapper';

  const table = document.createElement('table');
  table.className = 'ik-table';

  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  columns.forEach((column) => {
    headerRow.appendChild(createHeaderCell(column));
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  rows.forEach((row) => {
    const tr = document.createElement('tr');
    columns.forEach((column) => {
      const td = document.createElement('td');
      td.appendChild(createCellContent(row, column));
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  wrapper.appendChild(table);
  enableDragScroll(wrapper);
  root.replaceChildren(wrapper);
}

window.addEventListener('DOMContentLoaded', () => {
  renderIkTable('ik-table-root', IK_COLUMNS, IK_ROWS);
});
