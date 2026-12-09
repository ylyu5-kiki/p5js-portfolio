import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { THEMES, makeDreamTextures, fallbackTextures } from './visuals.js?v=20261209-fist-1';
import { DreamSequence, imageCoordinates } from './collage-state.mjs?v=20261209-fist-1';
import { DreamAudio } from './ambient-audio.js?v=20261209-fist-1';
import { DwellSelection, TwoPalmMenu, PalmRotation, FistFlipGesture, palmAngle, PageTurnGesture, TrashDropGesture, PinchGrabIntent, handScreenPoint, describeHand, beginTransform, transformFromHands } from './gestures.mjs?v=20261209-fist-1';
import { isPaperPlanePose, PaperLayerGesture, FoldTrayGesture, ScissorCutGesture } from './paper-gestures.mjs?v=20261209-fist-1';
import { drawMoodBackground, moodPreview } from './mood-backgrounds.mjs?v=20261209-fist-1';
import { icon, mountIcons } from './ui-icons.mjs?v=20261209-fist-1';
import { gestureControlFromElement, activateGestureControl } from './gesture-controls.mjs?v=20261209-fist-1';

import { HALO_ACTIONS, layoutSelectionHalo } from './selection-halo.mjs?v=20261209-fist-1';
import { startHandCamera } from './camera-startup.mjs?v=20261209-fist-1';

// 1. 每个素材是独立的图片；每个拼贴实例只记录位置、尺度、角度和层级。
const $ = selector => document.querySelector(selector);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
mountIcons();
function labelButton(selector, label) {
  const button = $(selector); button.setAttribute('aria-label', label); button.title = label;
}
const definitions = [
  { id: 'door', label: 'Sky door', hint: 'A door into another dream', url: './assets/dream-door.png', size: .32 },
  { id: 'eye', label: 'Watching eye', hint: 'Who is watching whom', url: './assets/dream-eye.png', size: .35 },
  { id: 'stairs', label: 'Endless stairs', hint: 'Go somewhere impossible', url: './assets/dream-stairs.png', size: .39 },
  { id: 'mushroom', label: 'Pink mushroom', hint: 'Scale can be impossible', url: './assets/dream-mushroom.png', size: .29 },
  { id: 'television', label: 'Memory television', hint: 'Now playing the sky', url: './assets/dream-television.png', size: .32 },
  { id: 'flower', label: 'Giant daisy', hint: 'Taller than a house', url: './assets/dream-flower.png', size: .23 },
  {"id": "goldfish", "label": "Flying goldfish", "hint": "Swimming through the air", "size": 0.33, "url": "./assets/dream-goldfish.png"},
  {"id": "window", "label": "Floating window", "hint": "Another sky outside", "size": 0.3, "url": "./assets/dream-window.png"},
  {"id": "moon", "label": "Crescent moon", "hint": "Bring the night into daylight", "size": 0.23, "url": "./assets/dream-moon.png"},
  {"id": "house", "label": "Pocket house", "hint": "A little home in the sky", "size": 0.33, "url": "./assets/dream-house.png"},
  {"id": "clock", "label": "Frozen time", "hint": "Dreams have no deadlines", "size": 0.24, "url": "./assets/dream-clock.png"},
  {"id": "butterfly", "label": "Violet butterfly", "hint": "Resting somewhere impossible", "size": 0.22, "url": "./assets/dream-butterfly.png"},
  {"id": "balloon", "label": "Drifting balloon", "hint": "Holding a piece of childhood", "size": 0.18, "url": "./assets/dream-balloon.png"},
  {"id": "rainbow", "label": "Rainbow fragment", "hint": "A bridge to anywhere", "size": 0.48, "url": "./assets/dream-rainbow.png"},
  {"id": "whale", "label": "Sky whale", "hint": "An ocean inside a dream", "size": 0.42, "url": "./assets/dream-whale.png"},
  {"id": "jellyfish", "label": "Glowing jellyfish", "hint": "A floating dream light", "size": 0.24, "url": "./assets/dream-jellyfish.png"},
  {"id": "swing", "label": "Empty swing", "hint": "Remember that afternoon", "size": 0.39, "url": "./assets/dream-swing.png"},
  {"id": "rocking-horse", "label": "Childhood rocking horse", "hint": "Ride into imagination", "size": 0.31, "url": "./assets/dream-rocking-horse.png"},
  {"id": "paper-boat", "label": "Paper boat", "hint": "Sail beyond the sky", "size": 0.26, "url": "./assets/dream-paper-boat.png"},
  {"id": "telephone", "label": "Dream telephone", "hint": "A call from another dream", "size": 0.28, "url": "./assets/dream-telephone.png"},
  {"id": "umbrella", "label": "Floating umbrella", "hint": "Fly upward in the rain", "size": 0.28, "url": "./assets/dream-umbrella.png"},
  {"id": "key", "label": "Dream key", "hint": "Every door is possible", "size": 0.2, "url": "./assets/dream-key.png"},
  {"id": "mirror", "label": "Sky mirror", "hint": "Another day in the mirror", "size": 0.27, "url": "./assets/dream-mirror.png"},
  {"id": "strawberry", "label": "Giant strawberry", "hint": "Scale follows your dream", "size": 0.24, "url": "./assets/dream-strawberry.png"},
  {"id": "wings", "label": "Angel wings", "hint": "Give anything a pair of wings", "size": 0.4, "url": "./assets/dream-wings.png"},
  {"id": "eye-flower", "label": "Watching flower", "hint": "Do flowers dream too", "size": 0.25, "url": "./assets/dream-eye-flower.png"},
  {"id": "cloud-tree", "label": "Cloud tree", "hint": "A treetop made of sky", "size": 0.33, "url": "./assets/dream-cloud-tree.png"},
  {"id": "bathtub", "label": "Sky bathtub", "hint": "Bathe in a blue dream", "size": 0.34, "url": "./assets/dream-bathtub.png"},
  {"id": "dream-train", "label": "Dream train", "hint": "The next stop has no name", "size": 0.34, "url": "./assets/dream-dream-train.png"},
  {"id": "suitcase", "label": "Sky suitcase", "hint": "Take some daylight with you", "size": 0.31, "url": "./assets/dream-suitcase.png"},
  {"id": "shell", "label": "Pearl shell", "hint": "Found on a dream shore", "size": 0.27, "url": "./assets/dream-shell.png"},
  {"id": "teacup", "label": "Cloud teacup", "hint": "A sip of soft sky", "size": 0.25, "url": "./assets/dream-teacup.png"},
  {"id": "strawberry-house", "label": "Strawberry cottage", "hint": "Live somewhere impossible", "size": 0.28, "url": "./assets/dream-strawberry-house.png"},
  {"id": "hot-air-balloon", "label": "Hot air balloon", "hint": "Let the dream rise higher", "size": 0.24, "url": "./assets/dream-hot-air-balloon.png"},
];
const assets = new Map();
const ASSETS_PER_PAGE = 48;
let assetPage = 0, assetPageCount = 1, materialsLoading = true;
let items = [], selectedId = null, themeIndex = 0;
let width = innerWidth, height = innerHeight, dragged = null, dragOffset = { x: 0, y: 0 };
let dragOrigin = null;
const trashDrop = new TrashDropGesture();
const dwellSelection = new DwellSelection(), twoPalmMenu = new TwoPalmMenu(), palmRotation = new PalmRotation();
const fistFlip = new FistFlipGesture();
const paperLayer = new PaperLayerGesture(), foldTray = new FoldTrayGesture(), scissorCut = new ScissorCutGesture();
let paperLayerActive = false;
let selectionFeedback = null, hoverItemId = null;
let savedProject = null, saveTimer, saveQueue = Promise.resolve(), restoring = false, exporting = false;
const history = [];
const sequence = new DreamSequence();
const artwork = $('#collage'), ctx = artwork.getContext('2d');
const atmosphere = $('#atmosphere'), atmosphereCtx = atmosphere.getContext('2d');
let backgroundKey = '';
let focusMode = false, experienceStarted = false, haloExpanded = false, lastHaloItem = null, haloLayoutKey = '';
let trayFoldedForHalo = false;
const status = $('#status');
function notify(message) { status.textContent = message; }
const sound = new DreamAudio((enabled, error) => {
  labelButton('#sound', enabled ? 'Mute ambient sound' : 'Enable ambient sound');
  $('#sound').innerHTML = icon(enabled ? 'sound' : 'muted');
  $('#sound').setAttribute('aria-pressed', String(enabled));
  if (error) notify(error);
});
document.addEventListener('pointerdown', e => { if (!e.target.closest('#sound')) void sound.unlock(); });
$('#sound').onclick = () => void sound.toggle();
document.addEventListener('visibilitychange', () => void sound.setHidden(document.hidden));

// 2. Three.js 只负责有纵深的天空和云；上方的 Canvas 2D 负责图片拼贴。
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, width / height, .1, 150);
camera.position.set(0, 1, 18); camera.lookAt(0, 2, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(width, height);
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('#world').prepend(renderer.domElement);
const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color(THEMES[0].top) }, bottom: { value: new THREE.Color(THEMES[0].horizon) } },
  vertexShader: 'varying vec3 vPos; void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 bottom;
    void main(){float h=smoothstep(-.2,.4,normalize(vPos).y);gl_FragColor=vec4(mix(bottom,top,h),1.0);
    #include <colorspace_fragment>
    }`,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(65, 32, 16), skyMaterial));
const clouds = [];
function makeClouds(texture) {
  [[-14, 8, -18, 15], [1, 10, -25, 15], [17, 5, -22, 17], [-17, -4, -19, 18], [0, -6, -22, 23], [18, -5, -20, 20], [-6, 1, -30, 12]].forEach(([x, y, z, scale], i) => {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: .82, depthWrite: false }));
    cloud.position.set(x, y, z); cloud.scale.set(scale, scale * .58, 1); cloud.material.rotation = (i % 3 - 1) * .05;
    scene.add(cloud); clouds.push(cloud);
  });
}
function resize() {
  width = innerWidth; height = innerHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  artwork.width = Math.round(width * ratio); artwork.height = Math.round(height * ratio);
  artwork.style.width = `${width}px`; artwork.style.height = `${height}px`;
  atmosphere.width = artwork.width; atmosphere.height = artwork.height;
  atmosphere.style.width = `${width}px`; atmosphere.style.height = `${height}px`;
  backgroundKey = '';
  paintAtmosphere();
  renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();
function paintAtmosphere() {
  const key = `${width}:${height}:${themeIndex}:${atmosphere.width}`;
  if (backgroundKey === key) return;
  backgroundKey = key;
  atmosphereCtx.setTransform(atmosphere.width / width, 0, 0, atmosphere.height / height, 0, 0);
  drawMoodBackground(atmosphereCtx, width, height, THEMES[themeIndex]);
}

// 3. 素材命中检测读取缩小后的 alpha；点击透明边缘不会误选一整块矩形。
async function registerAsset(definition) {
  if (definition.custom && /[^\x20-\x7e]/.test(definition.label)) definition = { ...definition, label: 'Imported fragment' };
  const image = new Image(); image.src = definition.url; await image.decode();
  const hitCanvas = document.createElement('canvas'); hitCanvas.width = 128; hitCanvas.height = Math.max(1, Math.round(128 * image.height / image.width));
  const hitCtx = hitCanvas.getContext('2d', { willReadFrequently: true }); hitCtx.drawImage(image, 0, 0, hitCanvas.width, hitCanvas.height);
  const asset = { ...definition, image, aspect: image.width / image.height, alpha: hitCtx.getImageData(0, 0, hitCanvas.width, hitCanvas.height).data, hitWidth: hitCanvas.width, hitHeight: hitCanvas.height };
  assets.set(asset.id, asset);
  const button = document.createElement('button'); button.className = 'material'; button.dataset.assetId = asset.id;
  button.dataset.search = `${asset.label} ${asset.hint || ''} ${asset.id}`.toLowerCase();
  const order = definitions.findIndex(definition => definition.id === asset.id);
  button.style.order = String(order >= 0 ? order : definitions.length + assets.size);
  const img = document.createElement('img'); img.src = asset.url; img.alt = ''; img.draggable = false;
  button.append(img); button.setAttribute('aria-label', asset.label);
  button.title = `${asset.label} · Hover to select`;
  button.onclick = () => { if (!dwellSelection.isLocked(performance.now())) addItem(asset.id); };
  $('#asset-grid').append(button);
  $('#asset-total').textContent = `${assets.size} fragments`;
  renderAssetPage(); return asset;
}
function renderAssetPage() {
  const query = $('#asset-search').value.trim().toLowerCase();
  const cards = [...document.querySelectorAll('.material')].sort((a, b) => Number(a.style.order) - Number(b.style.order));
  const matching = cards.filter(button => button.dataset.search.includes(query));
  assetPageCount = Math.max(1, Math.ceil(matching.length / ASSETS_PER_PAGE));
  $('#library').classList.toggle('single-page', assetPageCount === 1);
  assetPage = clamp(assetPage, 0, assetPageCount - 1);
  const visible = new Set(matching.slice(assetPage * ASSETS_PER_PAGE, (assetPage + 1) * ASSETS_PER_PAGE));
  cards.forEach(button => button.hidden = !visible.has(button));
  $('#asset-empty').hidden = matching.length > 0;
  const label = matching.length ? `Page ${assetPage + 1} of ${assetPageCount}` : 'No results';
  if ($('#asset-page-number').textContent !== label) $('#asset-page-number').textContent = label;
  const dots = $('#page-dots'); dots.replaceChildren();
  for (let page = 0; page < assetPageCount; page++) {
    const dot = document.createElement('span'); dot.className = `page-dot${page === assetPage ? ' active' : ''}`; dots.append(dot);
  }
  refreshPageControls();
}
function refreshPageControls() {
  const locked = materialsLoading || Boolean(dragged) || restoring || sequence.stage === 'waking';
  $('#asset-prev').disabled = locked || assetPage === 0;
  $('#asset-next').disabled = locked || assetPage >= assetPageCount - 1;
}
function changeAssetPage(direction) {
  if (materialsLoading || dragged || restoring || sequence.stage === 'waking') return;
  const next = clamp(assetPage + direction, 0, assetPageCount - 1);
  if (next === assetPage) return;
  assetPage = next; renderAssetPage();
  notify(`Fragments, page ${assetPage + 1} of ${assetPageCount}`);
}
$('#asset-search').addEventListener('input', () => { assetPage = 0; renderAssetPage(); });
$('#asset-prev').onclick = () => changeAssetPage(-1);
$('#asset-next').onclick = () => changeAssetPage(1);
const current = () => items.find(item => item.id === selectedId);
const cloneItems = () => items.map(({ born, ...item }) => ({ ...item }));
function remember() { history.push(cloneItems()); if (history.length > 30) history.shift(); }
function changed(message) {
  sequence.edit(items.length > 0, performance.now()); scheduleBackup(); refreshControls();
  if (message) notify(message);
}
function lockSelection(item, key = `item:${item.id}`, now = performance.now()) {
  dwellSelection.lock(key, now); palmRotation.reset();
  selectionFeedback = { itemId: item.id, until: now + dwellSelection.lockDuration, completedUntil: now + dwellSelection.lockDuration + 450 };
  document.body.classList.add('selection-locked');
}
function addItem(assetId, x = .61, y = .34) {
  if (sequence.stage === 'waking' || restoring) return null;
  if (items.length >= 40) { notify('The canvas holds up to 40 fragments. Remove one before adding another'); return null; }
  const asset = assets.get(assetId); if (!asset) return null;
  remember();
  const item = { id: crypto.randomUUID(), assetId, x, y, size: asset.size || .3, rotation: 0, flip: false, born: performance.now() };
  items.push(item); selectedId = item.id;
  lockSelection(item, `asset:${assetId}`);
  changed(`Added ${asset.label}. Move, resize or layer it`); return item;
}
function pick(x, y) {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i], asset = assets.get(item.assetId);
    const uv = imageCoordinates(item, x, y, width, height, asset.aspect);
    if (!uv) continue;
    const px = Math.min(asset.hitWidth - 1, Math.floor(uv.u * asset.hitWidth)), py = Math.min(asset.hitHeight - 1, Math.floor(uv.v * asset.hitHeight));
    if (asset.alpha[(py * asset.hitWidth + px) * 4 + 3] > 45) return item;
  }
  return null;
}
function startDrag(item, x, y, record = true) {
  if (!item || sequence.stage === 'waking') return;
  if (record) remember(); selectedId = item.id; dragged = item;
  dragOrigin = { x: item.x, y: item.y }; trashDrop.reset();
  dragOffset = { x: item.x - x / width, y: item.y - y / height }; refreshControls();
  updateTrashZone(x, y);
}
function moveDrag(x, y) {
  if (!dragged || sequence.stage === 'waking') return;
  updateTrashZone(x, y);
  const nx = clamp(x / width + dragOffset.x, 0, 1), ny = clamp(y / height + dragOffset.y, 0, 1);
  if (Math.abs(nx - dragged.x) + Math.abs(ny - dragged.y) < .0003) return;
  dragged.x = nx; dragged.y = ny; changed();
}
function insideTrashZone(x, y) {
  if ($('#trash-zone').hidden) return false;
  const box = $('#trash-zone').getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}
function updateTrashZone(x, y) {
  const zone = $('#trash-zone'); zone.hidden = !dragged || sequence.stage === 'waking';
  const inside = Boolean(dragged) && insideTrashZone(x, y);
  zone.classList.toggle('trash-hover', inside);
  const label = inside ? 'Release to remove this fragment' : 'Drop here to remove';
  if ($('#trash-label').textContent !== label) $('#trash-label').textContent = label;
  return inside;
}
function release() {
  dragged = null; dragOrigin = null; trashDrop.reset(); paperLayer.reset(); paperLayerActive = false;
  $('#trash-zone').hidden = true; $('#trash-zone').classList.remove('trash-hover');
  refreshPageControls(); refreshSelection();
}
function removeDraggedItem() {
  if (!dragged || sequence.stage === 'waking') return;
  const item = dragged;
  // 为删除单独保留一步撤销；恢复时回到抓取前的位置，避免恢复到回收区里。
  remember();
  const snapshot = history.at(-1).find(entry => entry.id === item.id);
  if (snapshot && dragOrigin) Object.assign(snapshot, dragOrigin);
  items.splice(items.indexOf(item), 1); selectedId = null; release();
  changed(`Removed ${assets.get(item.assetId).label}. Undo to restore it`);
}
artwork.addEventListener('pointerdown', event => {
  if (sequence.stage === 'waking') return;
  const item = pick(event.clientX, event.clientY);
  if (dwellSelection.isLocked(performance.now()) && item?.id !== selectedId) return;
  const previousId = selectedId; selectedId = item?.id || null;
  if (item && previousId !== item.id) lockSelection(item);
  if (item) { artwork.setPointerCapture(event.pointerId); startDrag(item, event.clientX, event.clientY); }
  refreshControls();
});
artwork.addEventListener('pointermove', e => moveDrag(e.clientX, e.clientY));
artwork.addEventListener('pointerup', e => {
  if (dragged && insideTrashZone(e.clientX, e.clientY)) removeDraggedItem();
  else release();
});
artwork.addEventListener('pointercancel', release);
window.addEventListener('blur', () => { if (dragged) awaitRelease = true; release(); });
artwork.addEventListener('wheel', e => {
  const item = pick(e.clientX, e.clientY); if (!item || sequence.stage === 'waking') return;
  e.preventDefault(); remember(); selectedId = item.id; item.size = clamp(item.size * Math.exp(-e.deltaY * .001), .06, 1.2); changed();
}, { passive: false });
function editSelected(action) {
  const item = current(); if (!item || sequence.stage === 'waking') return;
  remember(); action(item); changed();
}
$('#larger').onclick = () => editSelected(item => item.size = clamp(item.size * 1.13, .06, 1.2));
$('#smaller').onclick = () => editSelected(item => item.size = clamp(item.size / 1.13, .06, 1.2));
$('#rotate-left').onclick = () => editSelected(item => item.rotation -= Math.PI / 18);
$('#rotate-right').onclick = () => editSelected(item => item.rotation += Math.PI / 18);
function flipSelected() { editSelected(item => item.flip = !item.flip); }
$('#flip').onclick = flipSelected;
function setSelectedLayer(front, held = false) {
  const item = current(); if (!item || (dragged && !held) || restoring || sequence.stage === 'waking') return;
  const index = items.indexOf(item), destination = front ? items.length - 1 : 0;
  if (index === destination) return;
  if (!held) remember(); items.splice(index, 1);
  if (front) items.push(item); else items.unshift(item);
  if (!held) lockSelection(item, `control:${front ? 'forward' : 'backward'}`);
  else selectionFeedback = { itemId: item.id, until: performance.now() + 450, completedUntil: performance.now() + 900 };
  changed(front ? 'Fragment brought to the front' : 'Fragment sent to the back');
}
$('#forward').onclick = () => setSelectedLayer(true);
$('#backward').onclick = () => setSelectedLayer(false);
$('#tools-toggle').onclick = () => {
  const open = !document.body.classList.contains('fallback-tools');
  document.body.classList.toggle('fallback-tools', open);
  $('#tools-toggle').setAttribute('aria-expanded', String(open));
  labelButton('#tools-toggle', open ? 'Hide backup tools' : 'Show backup tools');
  closeMoodMenu();
};
function setHaloExpanded(open) {
  haloExpanded = open; haloLayoutKey = '';
  $('#selection-halo').dataset.expanded = String(open);
  $('#halo-more').setAttribute('aria-expanded', String(open));
  $('#halo-more').innerHTML = icon(open ? 'close' : 'more');
  labelButton('#halo-more', open ? 'Fewer sticker adjustments' : 'More sticker adjustments');
  if (!open && trayFoldedForHalo) {
    trayFoldedForHalo = false;
    setLibraryOpen(true);
  }
}
$('#halo-more').onclick = () => { setHaloExpanded(!haloExpanded); refreshSelection(); };
function duplicateSelected() {
  const item = current(); if (!item || items.length >= 40 || sequence.stage === 'waking') return;
  remember(); const copy = { ...item, id: crypto.randomUUID(), x: clamp(item.x + .04, 0, 1), y: clamp(item.y + .03, 0, 1), born: performance.now() };
  items.push(copy); selectedId = copy.id; lockSelection(copy); changed('Fragment duplicated'); return copy;
}
$('#duplicate').onclick = duplicateSelected;
function removeSelected() { editSelected(item => { items.splice(items.indexOf(item), 1); selectedId = null; release(); }); }
$('#delete').onclick = removeSelected;
function undo() {
  if (!history.length || sequence.stage === 'waking') return;
  items = history.pop().map(item => ({ ...item, born: 0 })); selectedId = null; release(); changed('Undid the previous change');
}
$('#undo').onclick = undo;
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected(); }
  if (e.key === 'Escape') { selectedId = null; release(); setFocusMode(false); setLibraryOpen(false); closeMoodMenu(); refreshControls(); }
});
function cycleSky(direction = 1) {
  if (sequence.stage === 'waking') return;
  chooseMood((themeIndex + direction + THEMES.length) % THEMES.length);
}
function chooseMood(index) {
  if (sequence.stage === 'waking' || restoring) return;
  if (index === themeIndex) { closeMoodMenu(); return; }
  themeIndex = index;
  if (items.length) changed();
  refreshControls(); closeMoodMenu();
}
function closeMoodMenu() { $('#mood-menu').hidden = true; $('#sky').setAttribute('aria-expanded', 'false'); }
function closeGestureGuide() { $('#gesture-guide').hidden = true; $('#gesture-help').setAttribute('aria-expanded', 'false'); }
function setLibraryOpen(open) {
  if (trayFoldedForHalo) {
    trayFoldedForHalo = false;
    if (open) {
      setHaloExpanded(false);
      $('#selection').hidden = true;
    }
  }
  document.body.classList.toggle('library-hidden', !open);
  $('#library-toggle').setAttribute('aria-expanded', String(open));
  labelButton('#library-toggle', open ? 'Close fragments' : 'Open fragments');
  $('#library').inert = !open;
  if (open) { closeMoodMenu(); closeGestureGuide(); }
  else { $('#material-groups').hidden = true; $('#library-options').setAttribute('aria-expanded', 'false'); }
}
$('#sky').onclick = () => {
  const open = $('#mood-menu').hidden;
  if (open) { setLibraryOpen(false); closeGestureGuide(); }
  $('#mood-menu').hidden = !open; $('#sky').setAttribute('aria-expanded', String(open));
};
$('#library-toggle').onclick = () => setLibraryOpen(document.body.classList.contains('library-hidden'));
$('#library-options').onclick = () => {
  const open = $('#material-groups').hidden;
  $('#material-groups').hidden = !open; $('#library-options').setAttribute('aria-expanded', String(open));
};
THEMES.forEach((mood, index) => {
  const preview = moodPreview(mood);
  for (const [container, className] of [['#mood-menu', 'mood-card'], ['#paper-swatches', 'paper-swatch']]) {
    const button = document.createElement('button'); button.className = className;
    button.dataset.mood = index;
    button.setAttribute('aria-label', `${mood.name} background paper`); button.title = mood.name;
    const image = document.createElement('img'); image.src = preview; image.alt = ''; button.append(image);
    button.onclick = () => chooseMood(index); $(container).append(button);
  }
});
function setFocusMode(focused) {
  focusMode = focused;
  document.body.classList.toggle('focus-mode', focused);
  $('#focus').setAttribute('aria-pressed', String(focused));
  labelButton('#focus', focused ? 'Show controls' : 'Hide controls');
  if (focused) {
    release(); resetGestureState(); awaitRelease = true; sparks.length = 0;
    setLibraryOpen(false); closeMoodMenu(); $('#gesture-guide').hidden = true;
    $('#gesture-help').setAttribute('aria-expanded', 'false');
  }
  refreshSelection();
}
$('#focus').onclick = () => setFocusMode(!document.body.classList.contains('focus-mode'));
document.addEventListener('pointerdown', event => {
  if (event.target === artwork) closeMoodMenu();
});

// 每批都可以逐张取材，或整组放进画布；整组仍只占一步撤销。
const materialSets = {
  batch02: [
    ['goldfish', .45, .32, .28], ['window', .67, .39, .23], ['moon', .84, .24, .16],
    ['house', .76, .65, .25], ['clock', .43, .58, .16], ['butterfly', .35, .43, .15],
    ['balloon', .87, .50, .13], ['rainbow', .55, .68, .36],
  ],
  batch03: [
    ['whale', .56, .26, .38], ['jellyfish', .83, .43, .18], ['swing', .44, .62, .27],
    ['rocking-horse', .73, .70, .22], ['paper-boat', .56, .70, .20],
    ['telephone', .83, .68, .19], ['umbrella', .37, .34, .22], ['key', .62, .46, .13],
    ['mirror', .70, .40, .20], ['strawberry', .91, .28, .16],
  ],
  batch04: [
    ['wings', .56, .27, .36], ['eye-flower', .79, .36, .18], ['cloud-tree', .38, .59, .22],
    ['bathtub', .65, .65, .28], ['dream-train', .81, .71, .22], ['suitcase', .48, .50, .25],
    ['shell', .86, .50, .16], ['teacup', .56, .72, .15], ['strawberry-house', .73, .57, .17],
    ['hot-air-balloon', .90, .27, .17],
  ],
};
const selectedMaterialSet = () => materialSets[$('#material-set').value] || materialSets.batch04;
$('#material-set').onchange = refreshControls;
$('#add-set').onclick = () => {
  const set = selectedMaterialSet();
  if (sequence.stage === 'waking' || restoring || !set.every(([id]) => assets.has(id))) return;
  if (items.length + set.length > 40) { notify('Remove some fragments before adding this collection'); return; }
  remember();
  const now = performance.now();
  for (const [assetId, x, y, size] of set) items.push({ id: crypto.randomUUID(), assetId, x, y, size, rotation: 0, flip: false, born: now });
  selectedId = null;
  changed(`Added ${set.length} fragments. Pinch one to arrange it`);
  setLibraryOpen(false);
  void flushBackup();
};
document.querySelectorAll('[data-set]').forEach(button => button.onclick = () => {
  $('#material-set').value = button.dataset.set; refreshControls(); $('#add-set').click();
});
$('#gesture-help').onclick = () => {
  const panel = $('#gesture-guide'); panel.hidden = !panel.hidden;
  if (!panel.hidden) { setLibraryOpen(false); closeMoodMenu(); }
  $('#gesture-help').setAttribute('aria-expanded', String(!panel.hidden));
};
$('#guide-close').onclick = closeGestureGuide;
let effectsEnabled = true;
const sparks = [];
function scatterStars(x, y, count = 22) {
  if (!effectsEnabled || sequence.stage === 'waking') return;
  for (let i = 0; i < count; i++) sparks.push({ x: x / width, y: y / height, vx: (Math.random() - .5) * .09, vy: -.025 - Math.random() * .065, life: 1.2 + Math.random() * .7, total: 1.9, size: 2 + Math.random() * 4, color: ['#fff5c5', '#f8c6df', '#e0d5ff'][i % 3] });
  if (sparks.length > 180) sparks.splice(0, sparks.length - 180);
}
$('#effects-toggle').onclick = () => {
  effectsEnabled = !effectsEnabled; if (!effectsEnabled) sparks.length = 0;
  $('#effects-toggle').setAttribute('aria-pressed', String(effectsEnabled));
  labelButton('#effects-toggle', effectsEnabled ? 'Disable star trails' : 'Enable star trails');
};
$('#preview-stars').onclick = () => {
  const item = current(); scatterStars((item?.x ?? .6) * width, (item?.y ?? .42) * height, 45);
};

// 4. 保存图片与可编辑草稿是两件事：PNG 下载到电脑，草稿留在本机 IndexedDB。
// IndexedDB 能保存自带素材的图片数据，不会上传到服务器。
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('somewhere-dream-collage', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('projects');
  request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
});
// 提前处理不可用环境的拒绝，避免影响画布启动。
database.catch(() => {});
function snapshot() {
  return { version: 1, items: cloneItems(), themeIndex, custom: [...assets.values()].filter(a => a.custom).map(({ id, label, url, size }) => ({ id, label, url, size, custom: true })) };
}
async function writeBackup(project) {
  const db = await database;
  await new Promise((resolve, reject) => {
    const transaction = db.transaction('projects', 'readwrite'); transaction.objectStore('projects').put(project, 'latest');
    transaction.oncomplete = resolve; transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error);
  });
  savedProject = project; $('#restore').hidden = !project.items.length;
  $('#draft-state').textContent = 'Draft saved on this device only';
}
function flushBackup() {
  clearTimeout(saveTimer);
  const project = snapshot();
  saveQueue = saveQueue.catch(() => {}).then(() => writeBackup(project)).catch(() => { $('#draft-state').textContent = 'Local draft could not be saved. Export an image'; });
  return saveQueue;
}
function scheduleBackup() {
  clearTimeout(saveTimer);
  $('#draft-state').textContent = 'Saving a local draft';
  saveTimer = setTimeout(flushBackup, 400);
}
async function readBackup() {
  try {
    const db = await database;
    savedProject = await new Promise((resolve, reject) => {
      const request = db.transaction('projects').objectStore('projects').get('latest'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    $('#restore').hidden = !savedProject?.items?.length;
  } catch { $('#draft-state').textContent = 'Local drafts are unavailable. Export an image'; }
}
$('#restore').onclick = async () => {
  if (!savedProject || restoring || sequence.stage === 'waking') return;
  restoring = true; refreshControls();
  try {
    const project = savedProject;
    for (const definition of project.custom || []) if (!assets.has(definition.id)) await registerAsset(definition);
    remember(); items = project.items.filter(item => assets.has(item.assetId)).map(item => ({ ...item, born: 0 }));
    themeIndex = clamp(project.themeIndex || 0, 0, THEMES.length - 1); selectedId = null; release();
    sequence.edit(items.length > 0, performance.now()); if (items.length) sequence.setStage('lucid', performance.now());
    notify('Editable draft restored');
  } catch { notify('The draft could not be fully restored. Try again'); }
  finally { restoring = false; refreshControls(); }
};
$('#import').onclick = () => {
  const requireNativeClick = () => {
    $('#import').classList.add('needs-native-click');
    labelButton('#import', 'Click to choose local images in the system file window');
    notify('Local file selection requires a mouse or touch action in the browser. Imported images can then be selected by hand.');
  };
  if (navigator.userActivation && !navigator.userActivation.isActive) { requireNativeClick(); return; }
  try {
    if ($('#upload').showPicker) $('#upload').showPicker();
    else $('#upload').click();
    $('#import').classList.remove('needs-native-click'); labelButton('#import', 'Import images');
  } catch (error) {
    if (error.name === 'NotAllowedError') requireNativeClick();
    else notify('The file window could not open. Click the import icon to try again.');
  }
};
$('#upload').onchange = async event => {
  if (sequence.stage === 'waking') return;
  for (const file of event.target.files) {
    if (![ 'image/png', 'image/jpeg', 'image/webp' ].includes(file.type)) { notify('Choose PNG, JPG or WebP images'); continue; }
    if (file.size > 4 * 1024 * 1024) { notify('Each image must be smaller than 4 MB'); continue; }
    if ([...assets.values()].filter(a => a.custom).length >= 8) { notify('You can import up to eight images'); break; }
    try {
      const url = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      const definition = { id: crypto.randomUUID(), label: file.name.replace(/\.[^.]+$/, '').slice(0, 18), url, custom: true, size: .3 };
      await registerAsset(definition); addItem(definition.id);
    } catch { notify('This image could not be opened'); }
  }
  event.target.value = '';
};
$('#save').onclick = async () => {
  if (!items.length || sequence.stage === 'waking' || exporting) return;
  exporting = true; refreshControls();
  const revision = sequence.revision;
  try {
    // 只导出天空与作品，选框、素材库、摄像头和页面文字都不会进入图片。
    renderer.render(scene, camera);
    const output = document.createElement('canvas');
    output.width = Math.round(width >= height ? 2200 : 2200 * width / height);
    output.height = Math.round(height >= width ? 2200 : 2200 * height / width);
    const out = output.getContext('2d'); out.drawImage(renderer.domElement, 0, 0, output.width, output.height);
    if (THEMES[themeIndex].scene !== 'clouds') drawMoodBackground(out, output.width, output.height, THEMES[themeIndex]);
    drawItems(out, output.width, output.height, performance.now(), 1, false, true);
    const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png')); if (!blob) throw new Error('export');
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `my-dream-${new Date().toISOString().replace(/[:.]/g, '-')}.png`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    const savedCurrent = sequence.markExported(revision);
    notify(savedCurrent ? 'PNG download requested. You can wake after the dream has formed' : 'Image exported. Save the new changes before waking');
  } catch { notify('Export failed. Your work is still on the canvas'); }
  finally { exporting = false; refreshControls(); }
};
$('#wake').onclick = () => {
  if (sequence.wake(performance.now())) { selectedId = null; release(); notify('Waking up. Dream fragments are fading'); refreshControls(); }
};
$('#reset').onclick = () => {
  if (sequence.stage === 'waking') return;
  // 重开前立即保留草稿；不覆盖苏醒后留下的上一场梦。
  clearTimeout(saveTimer);
  if (items.length) {
    const project = snapshot(); savedProject = project; $('#restore').hidden = false;
    saveQueue = saveQueue.catch(() => {}).then(() => writeBackup(project)).catch(() => {});
  }
  items = []; selectedId = null; history.length = 0; release(); sequence.reset(performance.now());
  notify('A new dream. Restore the previous draft to continue it'); refreshControls();
};

// 5. 手势映射：单手捏合=抓取；从素材库捏合=取出；双手捏合拉开=缩放。
let landmarker, stream, cameraTask = null, cameraActive = false, cameraGeneration = 0, lastVideoTime = -1, lastDetection = 0;
let pinchHeld = false, primaryLabel = null, scaling = null, handPoint = null, awaitRelease = false;
let controlsBlockedUntil = 0;
const pageTurn = new PageTurnGesture(), grabIntent = new PinchGrabIntent();
let postDropTarget = null;
let handLink = null;
function resetGestureState() {
  pageTurn.reset(); grabIntent.reset(); twoPalmMenu.reset(); palmRotation.reset(); fistFlip.reset();
  paperLayer.reset(); foldTray.reset(); scissorCut.reset(); paperLayerActive = false;
  dwellSelection.cancel(); hoverItemId = null; postDropTarget = null; handLink = null;
  document.querySelectorAll('.gesture-armed').forEach(el => el.classList.remove('gesture-armed'));
  $('#second-hand-cursor').hidden = true; $('#gesture-action').hidden = true; $('#gesture-feedback').hidden = true;
  handCursor.classList.remove('rotating', 'pinching');
}
const video = $('#webcam'), handCursor = $('#hand-cursor');
function stopCamera() {
  cameraGeneration++; stream?.getTracks().forEach(track => track.stop()); stream = null;
  video.srcObject = null; video.hidden = true; cameraActive = false; handCursor.hidden = true;
  document.body.classList.remove('hand-mode', 'fallback-tools');
  $('#tools-toggle').setAttribute('aria-expanded', 'false'); labelButton('#tools-toggle', 'Show backup tools');
  pinchHeld = false; primaryLabel = null; scaling = null; handPoint = null; awaitRelease = false; release(); resetGestureState();
  labelButton('#camera', 'Enable hand tracking'); $('#camera').setAttribute('aria-pressed', 'false'); $('#camera-state').textContent = 'Mouse mode';
  document.querySelectorAll('.gesture-hover').forEach(el => el.classList.remove('gesture-hover'));
}
function startCamera() {
  if (cameraActive) return Promise.resolve(true);
  if (cameraTask) return cameraTask;
  const generation = ++cameraGeneration;
  $('#camera').disabled = true; $('#camera').setAttribute('aria-busy', 'true'); $('#camera').classList.remove('camera-unavailable');
  $('#camera-state').textContent = 'Requesting camera';
  let phase = 'camera';
  const task = (async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'UnavailableError' });
      const requested = await startHandCamera({
        requestStream: () => navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false }),
        isCurrent: () => generation === cameraGeneration,
        attachStream: async requested => {
          stream = requested; video.srcObject = requested; video.hidden = false; await video.play();
        },
        prepareTracker: async () => {
          phase = 'model'; $('#camera-state').textContent = 'Camera open. Preparing hand tracking';
          if (landmarker) return;
          const { HandLandmarker, FilesetResolver } = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs');
          const files = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm');
          landmarker = await HandLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' }, runningMode: 'VIDEO', numHands: 2,
          });
        },
      });
      if (!requested || generation !== cameraGeneration) return false;
      cameraActive = true; lastVideoTime = -1; awaitRelease = true; grabIntent.reset(); pageTurn.reset();
      document.body.classList.add('hand-mode');
      document.body.classList.remove('fallback-tools'); $('#tools-toggle').setAttribute('aria-expanded', 'false'); labelButton('#tools-toggle', 'Show backup tools');
      labelButton('#camera', 'Disable hand tracking'); $('#camera').setAttribute('aria-pressed', 'true');
      $('#camera-state').textContent = 'Hover for one second to select. Open both palms to show fragments';
      return true;
    } catch (error) {
      if (generation !== cameraGeneration) return false;
      stopCamera();
      const messages = { NotAllowedError: 'Camera permission was not granted', NotFoundError: 'No camera was found', NotReadableError: 'The camera is being used by another application', UnavailableError: 'Use localhost or HTTPS for camera access' };
      const message = messages[error.name] || (phase === 'model' ? 'Hand tracking could not be loaded' : 'The camera could not start');
      $('#camera-state').textContent = `${message}. Mouse and touch remain available`;
      $('#camera').classList.add('camera-unavailable'); labelButton('#camera', `${message}. Select to retry`);
      return false;
    }
  })();
  cameraTask = task;
  void task.finally(() => {
    if (cameraTask === task) { cameraTask = null; $('#camera').disabled = false; $('#camera').removeAttribute('aria-busy'); }
  });
  return task;
}
$('#camera').onclick = () => { if (cameraActive) stopCamera(); else void startCamera(); };
$('#start').onclick = () => {
  if (experienceStarted) return;
  experienceStarted = true; $('#start-screen').hidden = true; $('#workspace').removeAttribute('inert');
  document.body.classList.remove('awaiting-start');
  void startCamera(); void sound.unlock();
};
$('#start').disabled = false;
function pinchStart(x, y) {
  if (sequence.stage === 'waking' || restoring || focusMode) return;
  const element = document.elementFromPoint(x, y), card = element?.closest('[data-asset-id]');
  if (card && !card.disabled) {
    const item = addItem(card.dataset.assetId, x / width, y / height); startDrag(item, x, y, false);
    if (item) dragOrigin = { x: .61, y: .46 };
  } else if (element === artwork) {
    const existing = pick(x, y);
    if (existing) { if (selectedId !== existing.id) lockSelection(existing); startDrag(existing, x, y); }
    else $('#camera-state').textContent = 'Take new fragments from the tray. Empty canvas does not create fragments';
  }
}
function showGestureFeedback({ x, y, mode = 'dwell', progress = 0, remaining = 0 }) {
  const feedback = $('#gesture-feedback'); feedback.hidden = false; feedback.dataset.mode = mode;
  feedback.style.left = `${clamp(x, 34, width - 34)}px`; feedback.style.top = `${clamp(y, 34, height - 34)}px`;
  feedback.style.setProperty('--progress', clamp(progress, 0, 1));
  $('#gesture-countdown').textContent = mode === 'dwell' ? (remaining / 1000).toFixed(1) : '';
  const glyph = { locked: 'lock', menu: 'hand', fold: 'fold', cut: 'scissors', flip: 'flip', ready: 'layers', front: 'front', back: 'back' }[mode];
  $('#gesture-feedback-icon').innerHTML = glyph ? icon(glyph) : '';
}
function updateSelectionFeedback(now) {
  const item = current(), feedback = $('#selection-feedback');
  const active = item && selectionFeedback?.itemId === item.id && now < selectionFeedback.completedUntil && !focusMode && sequence.stage !== 'waking';
  const locked = dwellSelection.isLocked(now);
  document.body.classList.toggle('selection-locked', locked);
  feedback.hidden = !active;
  if (!active) return;
  feedback.dataset.mode = locked ? 'locked' : 'confirmed';
  feedback.style.setProperty('--progress', locked ? Math.max(0, selectionFeedback.until - now) / dwellSelection.lockDuration : 1);
  const inset = item.size * Math.min(width, height) * .16;
  feedback.style.left = `${clamp(item.x * width + inset, 30, width - 30)}px`;
  feedback.style.top = `${clamp(item.y * height - inset, 34, height - 34)}px`;
  const glyph = locked ? 'lock' : 'check';
  if (feedback.dataset.glyph !== glyph) { feedback.dataset.glyph = glyph; feedback.querySelector('span').innerHTML = icon(glyph); }
}
function detectHands(now) {
  if (!cameraActive || video.readyState < 2 || video.currentTime === lastVideoTime || now - lastDetection < 65) return;
  lastVideoTime = video.currentTime; lastDetection = now;
  try {
    const result = landmarker.detectForVideo(video, now);
    const hands = result.landmarks.map((points, i) => ({
      ...describeHand(points), angle: palmAngle(points, video.videoWidth, video.videoHeight),
      label: result.handedness[i]?.[0]?.categoryName || String(i),
      ...handScreenPoint({ x: 1 - (points[4].x + points[8].x) / 2, y: (points[4].y + points[8].y) / 2 }, width, height)
    }));
    if (!hands.length) {
      awaitRelease = true; handCursor.hidden = true; pinchHeld = false; primaryLabel = null; scaling = null; handPoint = null;
      release(); resetGestureState(); $('#camera-state').textContent = 'Bring your hand into view, then hover over a fragment'; return;
    }
    if (primaryLabel && !hands.some(hand => hand.label === primaryLabel)) {
      awaitRelease = true; release(); pinchHeld = false; scaling = null; handPoint = null; resetGestureState();
    }
    const hand = hands.find(h => h.label === primaryLabel) || hands[0]; primaryLabel = hand.label;
    if (!handPoint) handPoint = { x: hand.x, y: hand.y };
    handPoint.x += (hand.x - handPoint.x) * .68; handPoint.y += (hand.y - handPoint.y) * .68;
    const { x, y } = handPoint, isPinching = hand.pose !== 'fist' && hand.ratio < (pinchHeld ? .48 : .30);
    handCursor.hidden = false; handCursor.style.left = `${x}px`; handCursor.style.top = `${y}px`; handCursor.classList.toggle('pinching', isPinching);
    const other = hands.find(h => h !== hand), secondCursor = $('#second-hand-cursor');
    secondCursor.hidden = !other;
    if (other) { secondCursor.style.left = `${other.x}px`; secondCursor.style.top = `${other.y}px`; }
    document.querySelectorAll('.gesture-hover, .gesture-armed, .dwell-target').forEach(el => el.classList.remove('gesture-hover', 'gesture-armed', 'dwell-target'));
    const element = document.elementFromPoint(x, y), onCanvas = element === artwork;
    const hovered = onCanvas ? pick(x, y) : null;
    const selectionLocked = dwellSelection.isLocked(now);
    const controlsBlocked = Boolean(dragged) || selectionLocked || now < controlsBlockedUntil;
    const control = controlsBlocked ? null : gestureControlFromElement(element);
    const card = !focusMode && !dragged ? element?.closest('[data-asset-id]:not(:disabled)') : null;
    $('#gesture-action').hidden = true; $('#gesture-feedback').hidden = true;
    handLink = null; hoverItemId = null;
    const artworkAvailable = !focusMode && !restoring && sequence.stage !== 'waking' && $('#gesture-guide').hidden && $('#mood-menu').hidden;
    const flipTarget = artworkAvailable && !other && onCanvas && (!hovered || hovered.id === selectedId) && !controlsBlocked ? selectedId : null;
    const fist = fistFlip.update({ ...hand, x: x / width, y: y / height }, flipTarget, awaitRelease || dragged || pageTurn.engaged, now);
    if (fist.claimed) {
      if (dragged) { lockSelection(dragged, `item:${dragged.id}`, now); release(); }
      dwellSelection.cancel(); scissorCut.reset(); palmRotation.reset(); grabIntent.reset(); pageTurn.reset();
      twoPalmMenu.reset(); foldTray.reset(); paperLayer.reset(); paperLayerActive = false; scaling = null; pinchHeld = false;
      handCursor.classList.remove('rotating', 'pinching');
      if (fist.progress) showGestureFeedback({ x, y, mode: 'flip', progress: fist.progress });
      if (fist.flip) { flipSelected(); scatterStars(x, y, 12); notify('Sticker mirrored. Undo restores it'); }
      return;
    }
    (control || card)?.classList.add('gesture-hover');
    if (awaitRelease) {
      if (isPinching || hand.ratio < .55) { $('#camera-state').textContent = 'Open your fingers before selecting or grabbing'; return; }
      awaitRelease = false;
    }
    const menuAllowed = !focusMode && !dragged && !restoring && sequence.stage !== 'waking';
    const bothOpen = hand.pose === 'open' && other?.pose === 'open';
    const menu = twoPalmMenu.update(bothOpen, now, !menuAllowed || selectionLocked);
    const folded = foldTray.update(bothOpen && menuAllowed && !selectionLocked ? {
      labels: [hand.label, other.label], distance: Math.hypot(hand.x - other.x, hand.y - other.y) / Math.min(width, height)
    } : null, now);
    if (bothOpen && menuAllowed) {
      dwellSelection.cancel(); palmRotation.reset(); scissorCut.reset(); paperLayer.reset(); pageTurn.reset(); grabIntent.reset();
      pinchHeld = false; scaling = null; paperLayerActive = false;
      if (folded.action) {
        setLibraryOpen(false); twoPalmMenu.fired = true;
        scatterStars((x + other.x) / 2, (y + other.y) / 2, 12);
      } else if (foldTray.state?.fired) twoPalmMenu.fired = true;
      else if (folded.progress > 0) showGestureFeedback({ x: (x + other.x) / 2, y: (y + other.y) / 2, mode: 'fold', progress: folded.progress });
      else {
        if (menu.progress) showGestureFeedback({ x: (x + other.x) / 2, y: (y + other.y) / 2, mode: 'menu', progress: menu.progress });
        if (menu.action) { setLibraryOpen(true); scatterStars((x + other.x) / 2, (y + other.y) / 2, 16); }
      }
      $('#camera-state').textContent = 'Spread both palms to browse. Bring them together to fold the collection away'; return;
    }
    const newGrab = grabIntent.update({ pinching: isPinching, open: hand.ratio >= .55 }, now);
    const controlInteraction = pageTurn.engaged;
    const activatedControl = pageTurn.update({ pinching: isPinching, target: control, blocked: controlsBlocked }, now);
    if (controlInteraction || pageTurn.engaged) {
      if (pageTurn.target && pageTurn.target === control) control.classList.add('gesture-armed');
      dwellSelection.cancel(); palmRotation.reset(); scissorCut.reset(); scaling = null; pinchHeld = isPinching;
      if (activatedControl && activateGestureControl(activatedControl)) {
        dwellSelection.lock(`control:${activatedControl.id || activatedControl.getAttribute('aria-label')}`, now);
      }
      return;
    }
    // Focus mode keeps its exit selectable, while all artwork gestures pause.
    if (sequence.stage === 'waking' || restoring || focusMode) {
      dwellSelection.cancel(); palmRotation.reset(); scissorCut.reset(); grabIntent.reset(); pinchHeld = isPinching;
      if (dragged) release();
      return;
    }
    if (newGrab && !dragged && (!selectionLocked || (onCanvas && hovered?.id === selectedId))) {
      dwellSelection.cancel(); palmRotation.reset(); pinchStart(x, y);
    }
    const both = isPinching && other && other.pose !== 'fist' && other.ratio < (scaling ? .48 : .30) && dragged && Math.hypot(hand.x - other.x, hand.y - other.y) >= 60;
    const layering = Boolean(isPinching && dragged && !insideTrashZone(x, y) && isPaperPlanePose(
      { x: hand.x / width, y: hand.y / height },
      other ? { x: other.x / width, y: other.y / height, pose: other.pose } : null, paperLayerActive));
    if (layering && scaling) paperLayer.reset();
    const layer = paperLayer.update(layering ? {
      itemId: dragged.id, hand: hand.label, table: other.label,
      x: hand.x / width, y: hand.y / height, tableX: other.x / width, tableY: other.y / height
    } : null, now);
    if (both) {
      paperLayerActive = false;
      if (!scaling) { scaling = beginTransform(dragged, hand, other); scatterStars(x, y, 10); }
      const next = transformFromHands(scaling, hand, other, width, height);
      if (Math.abs(next.size - dragged.size) + Math.abs(next.rotation - dragged.rotation) + Math.abs(next.x - dragged.x) + Math.abs(next.y - dragged.y) > .004) { Object.assign(dragged, next); changed(); }
      handLink = { a: hand, b: other };
    } else if (layering) {
      scaling = null; paperLayerActive = true; scissorCut.reset();
      handLink = { a: hand, b: other, paper: true };
      showGestureFeedback({ x: dragged.x * width, y: dragged.y * height, mode: layer.mode || 'ready', progress: layer.progress });
      if (layer.action) { setSelectedLayer(layer.action === 'front', true); scatterStars(dragged.x * width, dragged.y * height, 18); }
      $('#camera-state').textContent = 'Other palm is the paper plane. Lift the held sticker up for front, press down for back, and pause';
    } else {
      if ((scaling || paperLayerActive) && dragged) dragOffset = { x: dragged.x - x / width, y: dragged.y - y / height };
      paperLayerActive = false; scaling = null; if (isPinching) moveDrag(x, y);
    }
    const insideTrash = dragged ? updateTrashZone(x, y) : false;
    const removeId = trashDrop.update({ itemId: dragged?.id, pinching: isPinching, inside: insideTrash }, now);
    if (removeId) { removeDraggedItem(); grabIntent.afterDrop(now); controlsBlockedUntil = now + 350; pinchHeld = isPinching; dwellSelection.cancel(); palmRotation.reset(); return; }
    if (!isPinching && dragged && !insideTrash) {
      postDropTarget = dragged.id; lockSelection(dragged, `item:${dragged.id}`, now);
      release(); grabIntent.afterDrop(now); controlsBlockedUntil = now + 350;
    }
    pinchHeld = isPinching;
    if (dragged) { dwellSelection.cancel(); palmRotation.reset(); scissorCut.reset(); return; }
    const justDropped = items.find(item => item.id === postDropTarget);
    const scissorsPose = !isPinching && !other && hand.pose === 'peace';
    // A V already present at drop must be released or moved away before it can cut.
    if (postDropTarget && (!scissorsPose || !onCanvas || !justDropped || !imageCoordinates(justDropped, x, y, width, height, assets.get(justDropped.assetId).aspect))) postDropTarget = null;
    const key = card ? `asset:${card.dataset.assetId}` : control ? `control:${control.id || control.getAttribute('aria-label')}` : hovered ? `item:${hovered.id}` : null;
    const dwell = dwellSelection.update({ target: key, x: x / width, y: y / height,
      blocked: isPinching || Boolean(other) || scissorsPose || now < controlsBlockedUntil || hovered?.id === selectedId }, now);
    if (dwell.progress > 0 && !dwell.action) {
      (control || card)?.classList.add('dwell-target'); hoverItemId = hovered?.id || null;
      showGestureFeedback({ x, y, progress: dwell.progress, remaining: dwell.remaining });
    }
    if (dwell.action) {
      palmRotation.reset(); grabIntent.afterDrop(now);
      if (card) addItem(card.dataset.assetId, .61, .34);
      else if (control) activateGestureControl(control);
      else if (hovered) { selectedId = hovered.id; lockSelection(hovered, key, now); refreshControls(); }
      scatterStars(x, y, 12); $('#camera-state').textContent = 'Selected. Briefly locked to prevent a second selection';
    } else if (dwell.remainingLock > 0) {
      showGestureFeedback({ x, y, mode: 'locked', progress: dwell.remainingLock / dwellSelection.lockDuration });
    }
    const target = current(), eligible = !isPinching && !other && onCanvas && target && !dwellSelection.isLocked(now);
    const rotating = eligible && hand.pose === 'open' && (hovered?.id === target.id || (!hovered && palmRotation.state?.itemId === target.id));
    const turn = palmRotation.update(rotating ? { itemId: target.id, label: hand.label, angle: hand.angle, rotation: target.rotation } : null);
    if (turn?.changed) { if (turn.started) remember(); target.rotation = turn.rotation; changed(); }
    handCursor.classList.toggle('rotating', Boolean(rotating));
    const cut = scissorCut.update(eligible && scissorsPose && hovered?.id === target.id && target.id !== postDropTarget && $('#gesture-guide').hidden && $('#mood-menu').hidden
      ? { itemId: target.id, label: hand.label, x: x / width, y: y / height, gap: hand.scissorGap } : null, now);
    if (cut.progress > 0) showGestureFeedback({ x, y, mode: 'cut', progress: cut.progress });
    if (cut.action) {
      removeSelected(); dwellSelection.lock(`cut:${cut.action}`, now); controlsBlockedUntil = now + 900;
      grabIntent.afterDrop(now); scatterStars(x, y, 18); notify('Cutout removed. Undo restores it');
    }
    if (!isPinching && !other && hand.pose === 'open' && onCanvas && !hovered && !rotating) scatterStars(x, y, 2);
  } catch { stopCamera(); $('#camera-state').textContent = 'Tracking paused. Restart it or use the mouse'; }
}
window.addEventListener('pagehide', () => { stopCamera(); sound.dispose(); });

// 6. 绘制拼贴：先画数组前面的素材，后面的自然覆盖它。保存时复用同一个函数。
function drawItems(target, w, h, now, clarity, selection = true, forExport = false) {
  const waking = sequence.stage === 'waking';
  for (const item of items) {
    const asset = assets.get(item.assetId); if (!asset) continue;
    const progress = forExport ? 1 : clamp((now - item.born) / 900, 0, 1), growth = 1 - (1 - progress) ** 3;
    const iw = item.size * Math.min(w, h), ih = iw / asset.aspect;
    target.save(); target.translate(item.x * w, item.y * h - (waking ? (1 - clarity) * h * .035 : 0)); target.rotate(item.rotation);
    target.scale((item.flip ? -1 : 1) * (.85 + .15 * growth), .85 + .15 * growth);
    target.globalAlpha = growth * clarity; target.shadowColor = '#26325c30'; target.shadowBlur = Math.min(w, h) * .012; target.shadowOffsetY = Math.min(w, h) * .006;
    target.drawImage(asset.image, -iw / 2, -ih / 2, iw, ih); target.shadowColor = 'transparent';
    if (selection && item.id === hoverItemId && item.id !== selectedId && !waking) {
      const locked = item.id === selectedId && selectionFeedback?.itemId === item.id && now < selectionFeedback.until;
      target.globalAlpha = locked ? .85 + Math.sin(now / 90) * .12 : .85;
      target.strokeStyle = locked ? '#ffe3a1' : item.id === hoverItemId ? '#a7f3df' : '#fff7e8';
      target.lineWidth = locked ? 2.5 : 1.5; target.setLineDash(locked ? [] : [5, 5]);
      target.shadowColor = target.strokeStyle; target.shadowBlur = locked ? 18 : 5;
      target.strokeRect(-iw / 2 - 7, -ih / 2 - 7, iw + 14, ih + 14);
    }
    target.restore();
  }
}
function drawGestureEffects(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const spark = sparks[i]; spark.life -= dt;
    if (spark.life <= 0) { sparks.splice(i, 1); continue; }
    spark.x += spark.vx * dt; spark.y += spark.vy * dt;
    ctx.save(); ctx.globalAlpha = Math.min(1, spark.life / .7); ctx.translate(spark.x * width, spark.y * height);
    ctx.strokeStyle = spark.color; ctx.lineWidth = 1.4; ctx.shadowBlur = 10; ctx.shadowColor = spark.color;
    ctx.beginPath(); ctx.moveTo(-spark.size, 0); ctx.lineTo(spark.size, 0); ctx.moveTo(0, -spark.size); ctx.lineTo(0, spark.size); ctx.stroke(); ctx.restore();
  }
  if (handLink) {
    ctx.save(); ctx.strokeStyle = '#fff6d4b0'; ctx.lineWidth = 1; ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(handLink.a.x, handLink.a.y); ctx.lineTo(handLink.b.x, handLink.b.y); ctx.stroke();
    if (handLink.paper) {
      ctx.setLineDash([]); ctx.strokeStyle = '#dacbff'; ctx.fillStyle = '#dacbff18';
      const plane = handLink.b;
      for (const offset of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(plane.x - 42, plane.y + offset); ctx.lineTo(plane.x, plane.y - 12 + offset);
        ctx.lineTo(plane.x + 42, plane.y + offset); ctx.lineTo(plane.x, plane.y + 12 + offset); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

}
const stageNames = { sleep: ['01', 'Falling Asleep', 'Falling asleep'], forming: ['02', 'Dream Formation', 'Dream formation'], lucid: ['03', 'Lucid Dream', 'Lucid dream'], waking: ['04', 'Waking Up', 'Waking up'] };
let renderedStage = null;
function refreshSelection() {
  const item = current(), hidden = !item || Boolean(dragged) || sequence.stage === 'waking' || restoring || focusMode || !experienceStarted;
  if (!item && trayFoldedForHalo) setHaloExpanded(false);
  if (item && lastHaloItem !== item.id) { lastHaloItem = item.id; setHaloExpanded(false); }
  $('#selection-halo').hidden = hidden;
  $('#selection').hidden = hidden || !haloExpanded; $('#layer-controls').hidden = hidden;
  $('#forward').disabled = hidden || items.at(-1) === item;
  $('#backward').disabled = hidden || items[0] === item;
  if (item) { $('#selected-name').textContent = assets.get(item.assetId).label; $('#selected-size').textContent = `${Math.round(item.size * 100)}% · ${Math.round(item.rotation * 180 / Math.PI)}°`; }
  haloLayoutKey = ''; updateSelectionHalo(performance.now());
}
function updateSelectionHalo(now) {
  const halo = $('#selection-halo'), item = current();
  if (halo.hidden || !item) return;
  halo.classList.toggle('locked', dwellSelection.isLocked(now));
  const key = `${item.id}:${item.x.toFixed(4)}:${item.y.toFixed(4)}:${item.size.toFixed(4)}:${item.rotation.toFixed(3)}:${width}:${height}:${haloExpanded}:${document.body.className}:${$('#mood-menu').hidden}:${$('#gesture-guide').hidden}:${$('#material-groups').hidden}:${$('#webcam').hidden}:${$('#restore').hidden}`;
  if (key === haloLayoutKey) return;
  haloLayoutKey = key;
  const obstacles = ['.main-dock', '.file-dock', '.history-dock', '#library', '#material-groups', '#mood-menu', '#gesture-guide', '#webcam'].flatMap(selector => {
    const element = $(selector), style = getComputedStyle(element);
    if (element.hidden || element.closest('[inert]') || style.visibility === 'hidden' || style.display === 'none') return [];
    const rect = element.getBoundingClientRect();
    return rect.width && rect.height ? [{ selector, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }] : [];
  });
  const aspect = assets.get(item.assetId).aspect;
  let layout = layoutSelectionHalo(item, aspect, width, height, { expanded: haloExpanded, obstacles });
  if (haloExpanded && layout.controls.length < HALO_ACTIONS.length && !$('#library').inert && $('#gesture-guide').hidden && $('#mood-menu').hidden) {
    setLibraryOpen(false);
    trayFoldedForHalo = true;
    const remaining = obstacles.filter(rect => rect.selector !== '#library' && rect.selector !== '#material-groups');
    layout = layoutSelectionHalo(item, aspect, width, height, { expanded: true, obstacles: remaining });
  }
  halo.style.setProperty('--halo-target', `${layout.size}px`);
  const outline = $('#halo-outline'); outline.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const ellipse = outline.querySelector('ellipse');
  for (const name of ['cx', 'cy', 'rx', 'ry']) ellipse.setAttribute(name, layout[name]);
  outline.querySelector('path').setAttribute('d', layout.controls.filter(control => control.tether).map(control => `M${control.tether.x},${control.tether.y}L${control.x},${control.y}`).join(' '));
  const visible = new Set(layout.controls.map(control => control.id));
  for (const { id } of HALO_ACTIONS) document.getElementById(id).hidden = !visible.has(id);
  for (const control of layout.controls) {
    const button = document.getElementById(control.id);
    button.style.left = `${control.x}px`; button.style.top = `${control.y}px`;
  }
}
function refreshControls() {
  const locked = sequence.stage === 'waking' || restoring;
  $('#count').textContent = `${String(items.length).padStart(2, '0')} FRAGMENTS`;
  $('#theme-name').textContent = THEMES[themeIndex].name;
  $('#wake').disabled = !sequence.canWake || exporting;
  $('#wake').title = sequence.canWake ? 'Wake and let the dream fade' : 'Save the current image before waking';
  $('#save').disabled = !items.length || locked || exporting;
  labelButton('#save', exporting ? 'Exporting image' : 'Save image');
  const set = selectedMaterialSet();
  $('#material-set').disabled = locked;
  $('#add-set').disabled = locked || !set.every(([id]) => assets.has(id));
  labelButton('#add-set', `Add ${set.length} fragments`);
  $('#preview-stars').disabled = locked;
  $('#undo').disabled = !history.length || locked;
  $('#reset').disabled = locked; $('#sky').disabled = locked; $('#import').disabled = locked; $('#restore').disabled = locked;
  document.querySelectorAll('.material').forEach(el => el.disabled = locked);
  document.querySelectorAll('[data-set]').forEach(button => button.disabled = locked || !materialSets[button.dataset.set].every(([id]) => assets.has(id)));
  document.querySelectorAll('[data-mood]').forEach(button => { button.disabled = locked; button.setAttribute('aria-pressed', String(Number(button.dataset.mood) === themeIndex)); });
  paintAtmosphere();
  refreshPageControls();
  refreshSelection();
  $('#save-state').textContent = sequence.stage === 'waking' ? 'Image exported. Waking up' : items.length ? sequence.canWake ? 'Image exported. Ready to wake' : 'Unsaved changes' : 'Start with a fragment';
}
let previous = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - previous) / 1000, .05); previous = now;
  detectHands(now);
  const state = sequence.tick(now);
  updateSelectionFeedback(now);
  if (state.completedWake) {
    clearTimeout(saveTimer); items = []; selectedId = null; history.length = 0; release(); sparks.length = 0; resetGestureState();
    notify('The dream has faded. Restore the draft or start again'); refreshControls();
  }
  if (renderedStage !== state.stage) {
    renderedStage = state.stage; document.body.dataset.stage = state.stage;
    const [number, english, chinese] = stageNames[state.stage];
    $('#stage-number').textContent = number; $('#stage-english').textContent = english; $('#stage-chinese').textContent = chinese;
    document.querySelectorAll('[data-phase]').forEach(el => el.setAttribute('aria-current', String(el.dataset.phase === state.stage)));
    refreshControls();
  }
  updateSelectionHalo(now);
  $('#world').style.filter = state.stage === 'waking' ? `blur(${(1 - state.clarity) * 12}px)` : 'none';
  sound.update(state.stage, state.clarity);
  skyMaterial.uniforms.top.value.lerp(new THREE.Color(THEMES[themeIndex].top), 1 - Math.exp(-dt * 1.4));
  skyMaterial.uniforms.bottom.value.lerp(new THREE.Color(THEMES[themeIndex].horizon), 1 - Math.exp(-dt * 1.4));
  clouds.forEach((cloud, i) => { cloud.position.x += dt * (.035 + i * .006); if (cloud.position.x > 35) cloud.position.x = -35; });
  renderer.render(scene, camera);
  const ratio = artwork.width / width; ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height);
  drawItems(ctx, width, height, now, state.stage === 'sleep' ? 0 : state.clarity, !focusMode);
  if (state.stage !== 'waking' && !focusMode) drawGestureEffects(dt);
}
try {
  const [textureResult, imageResult] = await Promise.all([
    makeDreamTextures().catch(() => fallbackTextures()),
    Promise.allSettled(definitions.map(registerAsset)),
  ]);
  makeClouds(textureResult.cloud);
  await registerAsset({ id: 'cloud', label: 'Cloud fragment', hint: 'Cut out a piece of sky', url: textureResult.cloud.image.toDataURL(), size: .4 });
  const loaded = imageResult.filter(result => result.status === 'fulfilled').length;
  materialsLoading = false; renderAssetPage();
  $('#asset-loading').hidden = true; document.body.classList.remove('loading');
  notify(loaded === definitions.length ? 'Choose a fragment to begin' : 'Some fragments did not load. Use those available or reload');
  refreshControls(); void readBackup(); requestAnimationFrame(animate);
} catch {
  $('#asset-loading').textContent = 'Fragments could not finish loading. Check the connection and reload'; notify('The canvas could not start. Reload to try again');
}
