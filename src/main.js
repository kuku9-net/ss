import * as THREE from 'three';
import {Pane} from 'tweakpane';
import juliaFrag from './julia.frag?raw';

const juliaParams = {
    uC: {
        label: "C", type: "complex", initial: [-0.8, 0.156],
        range: [[-1, 1, 1e-3], [-1, 1, 1e-3]]
    },
    /*
    c = −0.123 + 0.745i 、吸引3周期点を持つ場合、ドゥアディのウサギ
    c = 0.4 + 0.3i 、カントール集合（ファトゥ塵）
    c = −1 、吸引2周期点を持つ場合
    c = −0.75 、吸引2周期点を持つ場
    c = −0.1 + 0.1i 、1つの単純閉曲線、擬円
    c = i 、樹形突起（デンドライト）
     */
    uMaxIter: {
        label: "max iter.", type: "i32", initial: 300,
        range: [50, 2000, 100]
    },
    uThreshold: {
        label: "threshold", type: "f32", initial: 2.0,
        range: [1.0, 5.0, 0.1]
    }
};

// === Canvas Setup ===
const threeCanvas = document.getElementById('threeCanvas');
const overlayCanvas = document.getElementById('overlayCanvas');
const overlayCtx = overlayCanvas.getContext('2d');

const width = window.innerWidth;
const height = window.innerHeight;
threeCanvas.width = overlayCanvas.width = width;
threeCanvas.height = overlayCanvas.height = height;

// === Renderer and Scene ===
const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas });
renderer.setSize(width, height);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const scene = new THREE.Scene();
const quad = new THREE.PlaneGeometry(2, 2);

// === Tweakpane ===
const PARAMS = {
    zoom: 1.0,
    offsetX: 0.0,
    offsetY: 0.0,
};
const pane = new Pane();
const uniforms = {
    uResolution: { value: new THREE.Vector2(width, height) },
    uZoom: { value: PARAMS.zoom },
    uOffset: { value: new THREE.Vector2(PARAMS.offsetX, PARAMS.offsetY) },
}
const params = juliaParams;
for(const k in params){
    const {label, type, initial, range} = params[k];
    if(type === "complex"){
        uniforms[k] = {value: new THREE.Vector2(initial[0], initial[1])};
        PARAMS[k + "_re"] = initial[0];
        pane.addBinding(PARAMS, k + '_re',
            { label: label + ".re", min: range[0][0], max: range[0][1], step: range[0][2] });
        PARAMS[k + "_im"] = initial[1];
        pane.addBinding(PARAMS, k + '_im',
            { label: label + ".im", min: range[1][0], max: range[1][1], step: range[1][2] });
    }else{
        uniforms[k] = {value: initial};
        PARAMS[k] = initial;
        pane.addBinding(PARAMS, k,
            { label: label, min: range[0], max: range[1], step: range[2] });
    }
}

// === ShaderMaterial ===
const material = new THREE.ShaderMaterial({
    vertexShader: `void main() { gl_Position = vec4(position, 1.0); }`,
    fragmentShader: juliaFrag,
    uniforms: uniforms
});
scene.add(new THREE.Mesh(quad, material));

// === Interaction: Zoom & Pan ===
let isDragging = false;
let lastMouse = { x: 0, y: 0 };

overlayCanvas.addEventListener('mousedown', (e) => {
  isDragging = true;
  lastMouse = { x: e.clientX, y: e.clientY };
});
overlayCanvas.addEventListener('mouseup', () => { isDragging = false; });
overlayCanvas.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const dx = (e.clientX - lastMouse.x) / width * PARAMS.zoom * 2;
  const dy = (e.clientY - lastMouse.y) / height * PARAMS.zoom * 2;
  PARAMS.offsetX -= dx;
  PARAMS.offsetY += dy;
  lastMouse = { x: e.clientX, y: e.clientY };
});

overlayCanvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const delta = e.deltaY > 0 ? 1.1 : 0.9;
  PARAMS.zoom *= delta;
});

// === Draw Overlay: Grid & Info ===
function calculateGridSpacing(zoom) {
    const base = Math.pow(10, Math.floor(Math.log10(zoom)));
    return base;
}

function generateTicks(min, max, spacing, maxNum){
    const ticks = [];
    for (let val = Math.ceil(min / spacing) * spacing; val <= max; val += spacing) {
        ticks.push(val);
    }
    const s = Math.ceil(ticks.length / maxNum);
    const centerIndex = (min < 0 && max > 0)
        ? ticks.indexOf(Math.min.apply(null, ticks.map(Math.abs)))
        : Math.ceil(ticks.length / 2);
    return ticks.filter((_, i) => (centerIndex + i) % s == 0);
}

function drawOverlay() {
  overlayCtx.clearRect(0, 0, width, height);
  overlayCtx.fillStyle = 'white';
  overlayCtx.font = '14px sans-serif';
  overlayCtx.fillText(`Zoom: ${(1/PARAMS.zoom).toFixed(4)}`, 10, 20);
  overlayCtx.fillText(`Offset: (${PARAMS.offsetX.toFixed(2)}, ${PARAMS.offsetY.toFixed(2)})`, 10, 40);
    overlayCtx.fillText(`C: ${PARAMS.uC_re.toFixed(2)}+${PARAMS.uC_im.toFixed(2)}i`, 10, 60);

  const spacing = calculateGridSpacing(PARAMS.zoom);
  overlayCtx.strokeStyle = 'rgba(255,255,255,0.2)';
  overlayCtx.beginPath();

  overlayCtx.font = '10px monospace';
  overlayCtx.fillStyle = 'rgba(255,255,255,0.5)';
  overlayCtx.textAlign = 'center';
  overlayCtx.textBaseline = 'top';

  const aspect = width / height;
  const viewWidth = 2 * PARAMS.zoom * aspect;
  const viewHeight = 2 * PARAMS.zoom;

  const left = PARAMS.offsetX - viewWidth / 2;
  const right = PARAMS.offsetX + viewWidth / 2;
  const top = PARAMS.offsetY - viewHeight / 2;
  const bottom = PARAMS.offsetY + viewHeight / 2;

  function complexToScreen(x, y) {
    let uv = {
        x: (x - PARAMS.offsetX) / PARAMS.zoom,
        y: -(y - PARAMS.offsetY) / PARAMS.zoom,
    };

    uv.x /= aspect;

    const screen = {
        x: (uv.x + 1.0) * 0.5 * width,
        y: (uv.y + 1.0) * 0.5 * height
    };
    return screen;
  }

  const drawLine = (p, dx, dy) => {
    overlayCtx.moveTo(p.x, p.y);
    overlayCtx.lineTo(p.x + dx, p.y + dy);
  }

    // パンの量がおかしい
  for (let x of generateTicks(left, right, spacing, 5)) {
    const p = complexToScreen(x, bottom);
    drawLine(p, 0, 15);
    overlayCtx.fillText(x.toFixed(2), p.x, 20);
  }

  overlayCtx.textAlign = 'left';
  overlayCtx.textBaseline = 'middle';

  for (let y of generateTicks(top, bottom, spacing, 5)) {
    const p = complexToScreen(left, y);
    drawLine(p, 15, 0);
    overlayCtx.fillText(y.toFixed(2), 20, p.y);
  }

  overlayCtx.stroke();
}

// === Animate ===
function animate() {
    material.uniforms.uZoom.value = PARAMS.zoom;
    material.uniforms.uOffset.value.set(PARAMS.offsetX, PARAMS.offsetY);
    for(const k in params){
        const {type} = params[k];
        if(type === "complex"){
            material.uniforms[k].value.set(PARAMS[k + "_re"], PARAMS[k + "_im"]);
        }else{
            material.uniforms[k].value = PARAMS[k];
        }
    }
    renderer.render(scene, camera);
    drawOverlay();
    requestAnimationFrame(animate);
}
animate();
