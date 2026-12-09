import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { MOODS } from './mood-backgrounds.mjs?v=20261209-selection-1';
import { loadP5 } from './p5-runtime.mjs?v=20261209-selection-1';

// 视觉参数集中放在这里。改颜色不必去找动画或手势代码。
export const THEMES = MOODS;
export const DREAM_NAMES = ['Sky door', 'Endless stairs', 'Watching garden', 'Rainbow house', 'Memory television', 'Floating window', 'Giant mushroom'];
const sphere = new THREE.SphereGeometry(1, 24, 16);
export const sharedGeometries = new Set([sphere]);
const material = color => new THREE.MeshStandardMaterial({ color, roughness: .8 });
function add(parent, geometry, mat, position = [0, 0, 0], scale = [1, 1, 1]) {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(...position); object.scale.set(...scale);
  object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
}
function box(parent, color, position, scale) { return add(parent, new THREE.BoxGeometry(1, 1, 1), material(color), position, scale); }
function textureFrom(canvas) {
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}
function drawing(width, height, draw) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'), width, height); return textureFrom(canvas);
}

// A. p5 生成草地和云。云的边界与明暗都用噪声控制，避免球体叠成的玩具感。
export async function makeDreamTextures() {
  const P5 = await loadP5();
  return new Promise((resolve, reject) => new P5(p => {
    p.setup = () => {
      try {
        p.pixelDensity(1); p.noCanvas(); p.noLoop(); p.noiseSeed(42);
        const grass = drawing(512, 512, (ctx, w, h) => {
          ctx.fillStyle = '#65934b'; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 26000; i++) {
            const x = p.random(w), y = p.random(h), light = p.noise(x * .018, y * .018);
            ctx.strokeStyle = `rgba(${45 + light * 75},${85 + light * 95},${32 + light * 35},.55)`;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + p.random(-2, 2), y - p.random(2, 9)); ctx.stroke();
          }
        });
        const cloud = drawing(384, 224, (ctx, w, h) => {
          const pixels = ctx.createImageData(w, h);
          const puffs = [[-.62, .14, .31, .30], [-.31, -.12, .38, .49], [.04, -.26, .36, .59], [.37, -.04, .36, .44], [.65, .17, .29, .27]];
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const u = x / w * 2 - 1, v = y / h * 2 - 1;
            const noise = p.noise(x * .035, y * .035), fine = p.noise(x * .095, y * .095);
            let density = -10, nx = 0, ny = 0;
            for (const [cx, cy, rx, ry] of puffs) {
              const dx = (u - cx) / rx, dy = (v - cy) / ry, d = 1 - dx * dx - dy * dy;
              if (d > density) { density = d; nx = dx; ny = dy; }
            }
            const alpha = THREE.MathUtils.smoothstep(density + (noise - .5) * .8, -.24, .32);
            const nz = Math.sqrt(Math.max(0, density));
            const light = Math.max(0, -.34 * nx - .78 * ny + .52 * nz);
            const shade = (1 - light) * .65 + (1 - noise) * .17 + (1 - fine) * .06;
            const i = (y * w + x) * 4;
            pixels.data[i] = 255 - shade * 100; pixels.data[i + 1] = 253 - shade * 80;
            pixels.data[i + 2] = 252 - shade * 46; pixels.data[i + 3] = alpha * 245;
          }
          ctx.putImageData(pixels, 0, 0);
        });
        resolve(finishTextures(grass, cloud));
      } catch (error) { reject(error); }
      // Removing any p5 sketch also disposes shared p5.sound nodes.
      finally { p.noLoop(); }
    };
  }));
}

// 即使 p5 下载失败，原型也能用 Canvas 纹理继续运行。
export function fallbackTextures() {
  const grass = drawing(64, 64, (ctx, w, h) => { ctx.fillStyle = '#729451'; ctx.fillRect(0, 0, w, h); });
  const cloud = drawing(256, 128, (ctx, w, h) => {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, 60);
    glow.addColorStop(0, '#fff'); glow.addColorStop(1, '#ffffff00'); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  });
  return finishTextures(grass, cloud);
}
function finishTextures(grass, cloud) {
  const portal = drawing(512, 768, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#638ed4'); sky.addColorStop(.6, '#b6ceee'); sky.addColorStop(1, '#f7cbe2');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      const x = Math.sin(i * 12.3) * 200 + 100, y = i * 82;
      ctx.drawImage(cloud.image, x - 80, y, 410, 240);
    }
    const field = ctx.createLinearGradient(0, h * .82, 0, h); field.addColorStop(0, '#99ad78'); field.addColorStop(1, '#4f783e');
    ctx.fillStyle = field; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * .89); ctx.quadraticCurveTo(w * .4, h * .78, w, h * .91); ctx.lineTo(w, h); ctx.fill();
  });
  const checker = drawing(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#efeadf'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#858895'; ctx.fillRect(0, 0, w / 2, h / 2); ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
  });
  checker.wrapS = checker.wrapT = THREE.RepeatWrapping;
  const eye = drawing(512, 256, (ctx, w, h) => {
    ctx.save(); ctx.translate(w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(-220, 0); ctx.bezierCurveTo(-110, -140, 115, -140, 220, 0); ctx.bezierCurveTo(100, 115, -110, 115, -220, 0); ctx.closePath();
    const white = ctx.createLinearGradient(0, -100, 0, 100); white.addColorStop(0, '#c2b8c9'); white.addColorStop(.5, '#f4e6dc'); white.addColorStop(1, '#a3a1b7'); ctx.fillStyle = white; ctx.fill(); ctx.clip();
    const iris = ctx.createRadialGradient(0, 0, 20, 0, 0, 85); iris.addColorStop(0, '#172c4b'); iris.addColorStop(.4, '#416a92'); iris.addColorStop(.8, '#7993ad'); iris.addColorStop(1, '#303c59');
    ctx.fillStyle = iris; ctx.beginPath(); ctx.arc(0, 0, 85, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 140; i++) { const a = i / 140 * Math.PI * 2; ctx.strokeStyle = `rgba(204,206,180,${.13 + (i % 5) * .04})`; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * 78, Math.sin(a) * 78); ctx.stroke(); }
    ctx.fillStyle = '#16253d'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffffb0'; ctx.beginPath(); ctx.ellipse(-24, -33, 13, 18, -.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  const television = drawing(512, 384, (ctx, w, h) => {
    ctx.drawImage(portal.image, 0, 0, w, h);
    ctx.fillStyle = '#293e68'; ctx.textAlign = 'center'; ctx.font = '36px monospace'; ctx.fillText('have we met', w / 2, h * .49); ctx.fillText('in a dream?', w / 2, h * .59);
    for (let y = 0; y < h; y += 4) { ctx.fillStyle = '#17355825'; ctx.fillRect(0, y, w, 1); }
  });
  return { grass, cloud, portal, checker, eye, television };
}

// B. 门内的天空是另一张纹理。原型没有真正穿越传送门的功能。
function archShape(width, height) {
  const r = width / 2, shape = new THREE.Shape(); shape.moveTo(-r, 0); shape.lineTo(r, 0); shape.lineTo(r, height - r);
  shape.absarc(0, height - r, r, 0, Math.PI, false); shape.lineTo(-r, 0); return shape;
}
function arch(parent, textures, width = 1.3, height = 2.65) {
  const geometry = new THREE.ShapeGeometry(archShape(width, height), 32), position = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) + width / 2) / width, position.getY(i) / height);
  add(parent, geometry, new THREE.MeshBasicMaterial({ map: textures.portal, side: THREE.DoubleSide }), [0, .25, 0]);
  const outer = archShape(width + .24, height + .12), hole = archShape(width, height);
  outer.holes.push(hole);
  add(parent, new THREE.ExtrudeGeometry(outer, { depth: .16, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .025, bevelThickness: .025, curveSegments: 32 }), material('#eee3d6'), [0, .25, .025]);
  box(parent, '#d8c4b7', [0, .2, .08], [width + .38, .13, .48]);
}
function door(parent, textures) {
  arch(parent, textures);
  const hinge = new THREE.Group(); hinge.position.set(-.74, .25, .16); hinge.rotation.y = -.92; parent.add(hinge);
  box(hinge, '#c493ad', [.62, 1.1, 0], [1.24, 2.2, .09]);
  for (const y of [.63, 1.63]) {
    box(hinge, '#b1819e', [.62, y, .055], [.94, .78, .025]);
    box(hinge, '#d0a1b9', [.62, y, .07], [.82, .64, .025]);
  }
  add(hinge, sphere, material('#bba16a'), [1.07, 1.06, .12], [.055, .055, .055]);
}
function stairs(parent, textures) {
  for (let i = 0; i < 11; i++) {
    box(parent, '#e9e1dc', [0, .22 + i * .16, 1.95 - i * .31], [1.45, .14, .35]);
    // 右侧细栏杆强调透视，台阶下方留空。
    box(parent, '#e7dfe1', [.78, .63 + i * .16, 1.95 - i * .31], [.035, .8, .035]);
  }
  const rail = box(parent, '#f5e8df', [.78, 1.82, .4], [.045, .045, 3.65]); rail.rotation.x = Math.atan(.16 / .31);
  const portal = new THREE.Group(); parent.add(portal); portal.position.set(0, 1.75, -1.5); arch(portal, textures, 1.5, 2.9);
}
function flower(parent, textures, x, z, height, watching = false) {
  add(parent, new THREE.CylinderGeometry(.025, .04, height, 6), material('#42674b'), [x, .22 + height / 2, z]);
  const head = new THREE.Group(); parent.add(head); head.position.set(x, .22 + height, z);
  for (let j = 0; j < 10; j++) {
    const a = j / 10 * Math.PI * 2, petal = add(head, sphere, material('#f5e5df'), [Math.cos(a) * .32, Math.sin(a) * .32, 0], [.13, .3, .04]); petal.rotation.z = a - Math.PI / 2;
  }
  add(head, sphere, material('#b9a06c'), [0, 0, .025], [.22, .22, .09]);
  if (watching) add(head, new THREE.PlaneGeometry(.48, .26), new THREE.MeshBasicMaterial({ map: textures.eye, transparent: true, depthWrite: false }), [0, 0, .13]);
}
function house(parent) {
  box(parent, '#e4d9dc', [0, .85, 0], [1.3, 1.25, 1]);
  const roof = add(parent, new THREE.ConeGeometry(1.1, .75, 4), new THREE.MeshPhysicalMaterial({ color: '#dcbbdf', metalness: .2, roughness: .28, iridescence: 1, iridescenceIOR: 1.4 }), [0, 1.85, 0]); roof.rotation.y = Math.PI / 4;
  for (let i = 0; i < 6; i++) box(parent, ['#deb5ce', '#e6d4ae', '#c7d7ae', '#b4d6d4', '#b1c5e4', '#c8b5df'][i], [-.65 + i * .26, .86, .515], [.1, 1.24, .035]);
  box(parent, '#f4f0d0', [0, .65, .54], [.34, .8, .06]);
}
function tv(parent, textures) {
  box(parent, '#c9c1ae', [0, .85, 0], [1.8, 1.3, .9]);
  box(parent, '#8a8b85', [-.16, .86, .47], [1.37, 1.04, .06]);
  add(parent, new THREE.PlaneGeometry(1.23, .89), new THREE.MeshBasicMaterial({ map: textures.television }), [-.16, .86, .51]);
  for (const y of [.65, 1.08]) { const knob = add(parent, new THREE.CylinderGeometry(.085, .085, .06, 16), material('#727776'), [.71, y, .5]); knob.rotation.x = Math.PI / 2; }
  for (const x of [-.6, .6]) box(parent, '#9c978a', [x, .12, 0], [.15, .24, .45]);
}
function windowFrame(parent, textures) {
  add(parent, new THREE.PlaneGeometry(1.45, 1.9), new THREE.MeshBasicMaterial({ map: textures.portal, side: THREE.DoubleSide }), [0, 1.25, 0]);
  for (const x of [-.79, .79]) box(parent, '#dfd0bc', [x, 1.25, .06], [.11, 2.13, .16]);
  for (const y of [.24, 2.26]) box(parent, '#dfd0bc', [0, y, .06], [1.69, .11, .16]);
  box(parent, '#e7dccb', [0, 1.25, .12], [.06, 2, .08]); box(parent, '#e7dccb', [0, 1.25, .12], [1.5, .06, .08]);
  parent.rotation.z = -.11;
}
function mushroom(parent) {
  add(parent, new THREE.CylinderGeometry(.18, .32, 1.4, 14), material('#e8d9c4'), [0, .9, 0]);
  add(parent, new THREE.SphereGeometry(.95, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), material('#cd93a2'), [0, 1.55, 0], [1.1, .65, 1.1]);
  add(parent, new THREE.CircleGeometry(1.04, 32), material('#dcc8b8'), [0, 1.55, 0]).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = .25 + (i % 3) * .24, y = 1.55 + Math.sqrt(1 - r * r) * .58;
    add(parent, sphere, material('#f2e5d7'), [Math.cos(a) * r, y, Math.sin(a) * r], [.12, .035, .13]);
  }
}
export function buildDream(parent, type, textures) {
  // 花园、小屋、电视和蘑菇带一小块草地；门和窗直接漂浮。
  if ([2, 3, 4, 6].includes(type)) {
    add(parent, new THREE.CylinderGeometry(1.3, 1.04, .22, 27), new THREE.MeshStandardMaterial({ map: textures.grass, color: '#a7b68b', roughness: 1 }), [0, .08, 0], [1, 1, .85]);
    for (let i = 0; i < 10; i++) { const a = i * 2.4; add(parent, sphere, material('#e6dfc6'), [Math.cos(a), .22, Math.sin(a) * .72], [.025, .035, .025]); }
  }
  if (type === 0) door(parent, textures);
  if (type === 1) stairs(parent, textures);
  if (type === 2) { flower(parent, textures, 0, 0, 1.8, true); flower(parent, textures, -.6, .25, .85); flower(parent, textures, .6, -.1, 1.1); }
  if (type === 3) house(parent);
  if (type === 4) tv(parent, textures);
  if (type === 5) windowFrame(parent, textures);
  if (type === 6) mushroom(parent);
}

// C. 环境是固定舞台，交互梦境是可移动演员。二者分开，拖动不会拖走整片草地。
export function buildAtmosphere(scene, textures, sunlight) {
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { topColor: { value: new THREE.Color(THEMES[0].top) }, bottomColor: { value: new THREE.Color(THEMES[0].horizon) } },
    vertexShader: 'varying vec3 vPosition; void main(){vPosition=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
      varying vec3 vPosition;
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      void main() {
        float h = smoothstep(-0.12, 0.35, normalize(vPosition).y);
        gl_FragColor = vec4(mix(bottomColor, topColor, h), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), skyMaterial); scene.add(sky);
  const groundTexture = textures.grass.clone(); groundTexture.wrapS = groundTexture.wrapT = THREE.RepeatWrapping; groundTexture.repeat.set(35, 35);
  const ground = add(scene, new THREE.PlaneGeometry(150, 150), new THREE.MeshStandardMaterial({ map: groundTexture, color: '#b1c198', roughness: 1 }), [0, -3.4, -20]); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  // 大尺度椭球做远山，地表重复细纹理，与小岛的独立草坪形成尺度差。
  for (const [x, z, size] of [[-18, -27, 21], [23, -34, 28], [-35, -50, 32]]) {
    add(scene, sphere, new THREE.MeshStandardMaterial({ color: '#7b9d68', roughness: 1, map: groundTexture }), [x, -7.2, z], [size, 5.8, size * .55]);
  }
  const pathTexture = textures.checker.clone(); pathTexture.repeat.set(2, 16);
  const path = add(scene, new THREE.PlaneGeometry(3.4, 32), new THREE.MeshStandardMaterial({ map: pathTexture, roughness: .33, metalness: .15 }), [1.1, -3.385, -7]); path.rotation.x = -Math.PI / 2; path.castShadow = false;
  const clouds = [];
  // 透明纹理始终朝向相机；不同距离和尺寸让天空有纵深。
  const positions = [[-16, 10, -24, 15], [-3, 11, -30, 12], [15, 10, -26, 18], [-13, 4, -18, 11], [16, 3, -24, 14], [-5, -1, -30, 15], [8, -1, -33, 18], [-20, -2, -20, 11], [24, 6, -34, 16], [5, 6, -38, 10]];
  for (const [x, y, z, width] of positions) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures.cloud, transparent: true, depthWrite: false, opacity: .92, fog: true, toneMapped: false }));
    cloud.position.set(x, y, z); cloud.scale.set(width, width * 224 / 384, 1); scene.add(cloud); clouds.push(cloud);
  }
  // 远处的巨大眼睛保持低透明度，像嵌在云层中的记忆。
  const eye = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures.eye, transparent: true, depthWrite: false, opacity: .22, fog: true }));
  eye.position.set(-10, 7.7, -23); eye.scale.set(8.6, 4.3, 1); scene.add(eye);
  const rainbow = new THREE.Group(); rainbow.position.set(-6, -3.3, -16); rainbow.rotation.y = -.1; scene.add(rainbow);
  const rainbowColors = ['#f6b6c7', '#f6d0b8', '#f6e7bb', '#c6e0c1', '#bbd6ef', '#c9c0e8'];
  rainbowColors.forEach((color, i) => add(rainbow, new THREE.TorusGeometry(6 - i * .16, .12, 8, 96, Math.PI), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .32, depthWrite: false, fog: true })));
  // 薄膜气泡：用视线和法线的夹角画彩色边缘，不需要外部环境贴图。
  const bubbleMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){vec4 pos=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-pos.xyz);gl_Position=projectionMatrix*pos;}',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){float edge=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.5);vec3 c=.72+.28*cos(vec3(0.0,2.1,4.2)+vN.y*5.0+vN.x*3.0);gl_FragColor=vec4(c,edge*.48+.015);}',
  });
  const bubbles = [];
  for (const [x, y, z, r] of [[-4, 2, -2, .38], [5, 4, -4, .55], [7, -.7, -1, .29], [-6, -.4, -3, .22], [2, 5, -8, .2]]) {
    const bubble = add(scene, sphere, bubbleMaterial, [x, y, z], [r, r, r]); bubble.castShadow = false; bubbles.push({ mesh: bubble, y });
  }
  // 远近不等的小白花，使用实例化把数百朵花合并成少量绘制调用。
  const blossoms = new THREE.InstancedMesh(new THREE.CircleGeometry(.045, 5), new THREE.MeshBasicMaterial({ color: '#f0e8d4', side: THREE.DoubleSide }), 420);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 420; i++) {
    let x = (Math.random() - .5) * 36; if (Math.abs(x - 1.1) < 1.9) x += x < 1.1 ? -2 : 2;
    dummy.position.set(x, -3.36 + Math.random() * .12, 8 - Math.random() * 38); dummy.rotation.x = -Math.PI / 2 + Math.random() * .4; dummy.scale.setScalar(.5 + Math.random() * 1.7); dummy.updateMatrix(); blossoms.setMatrixAt(i, dummy.matrix);
  }
  scene.add(blossoms);
  const topTarget = new THREE.Color(), bottomTarget = new THREE.Color(), cloudTarget = new THREE.Color();
  return {
    update(time, dt, themeIndex) {
      const theme = THEMES[themeIndex], mix = 1 - Math.exp(-dt * 1.5);
      topTarget.set(theme.top); bottomTarget.set(theme.horizon); cloudTarget.set(theme.cloud);
      skyMaterial.uniforms.topColor.value.lerp(topTarget, mix); skyMaterial.uniforms.bottomColor.value.lerp(bottomTarget, mix);
      scene.fog.color.lerp(new THREE.Color(theme.fog), mix); sunlight.color.lerp(new THREE.Color(theme.light), mix);
      clouds.forEach((cloud, i) => { cloud.position.x += dt * (.035 + i * .004); if (cloud.position.x > 35) cloud.position.x = -35; cloud.material.color.lerp(cloudTarget, mix); });
      bubbles.forEach((bubble, i) => { bubble.mesh.position.y = bubble.y + Math.sin(time * .22 + i) * .3; });
      eye.material.opacity = .18 + Math.sin(time * .12) * .025;
    },
  };
}
