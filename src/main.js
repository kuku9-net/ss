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
const gridCanvas = document.getElementById('gridCanvas');
const gridCtx = gridCanvas.getContext('2d');
const overlayCanvas = document.getElementById('overlayCanvas');
const overlayCtx = overlayCanvas.getContext('2d');

const width = window.innerWidth;
const height = window.innerHeight;
for(const c of [threeCanvas, gridCanvas, overlayCanvas]){
    c.width = width;
    c.height = height;
}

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

overlayCanvas.addEventListener('mousemove', (e) => {
    if(e.buttons === 1){
        const dx = e.movementX * PARAMS.zoom / 400;
        const dy = e.movementY * PARAMS.zoom / 400;
        PARAMS.offsetX -= dx;
        PARAMS.offsetY += dy;
    }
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
    const iMin = Math.ceil(min/spacing);
    const iMax = Math.ceil(max/spacing);
    const iSpacing = Math.max(1, Math.ceil((iMax - iMin) / maxNum));
    const iPhase = iMin % iSpacing;
    const ticks = [];
    for (let i = iMin - iPhase; i < iMax; i += iSpacing) {
        ticks.push(i * spacing);
    }
    return ticks;
}
function drawGrid(){
  gridCtx.clearRect(0, 0, width, height);

  const spacing = calculateGridSpacing(PARAMS.zoom);
  gridCtx.strokeStyle = 'rgba(255,255,255,0.2)';
  gridCtx.beginPath();

  gridCtx.font = '10px monospace';
  gridCtx.fillStyle = 'rgba(255,255,255,0.5)';
  gridCtx.textAlign = 'center';
  gridCtx.textBaseline = 'top';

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
    gridCtx.moveTo(p.x, p.y);
    gridCtx.lineTo(p.x + dx, p.y + dy);
  }

  function formatNumber(num) {
      const abs = Math.round(Math.abs(num) * 1e8) / 1e8;
      const sign = num < 0 ? "-" : "";

      // 符号なしで文字数が5以下ならそのまま（toStringで良い）
      const raw = abs.toString();
      if (raw.replace('.', '').length <= 5) {
          return sign + raw;
      }

      // 指数表記で桁を合わせる（有効数字5桁）
      let exp = abs.toExponential(5); // 例えば 1.2345e+6
      // 指数表記にした後、無駄な0や"+"を削って短縮
      exp = exp.replace("e+", "e").replace(/(\.\d*?)0+(?=e|$)/, "$1").replace(/\.e/, "e");

      return sign + exp;
  }

  for (let x of generateTicks(left, right, spacing, 5)) {
    const p = complexToScreen(x, bottom);
    drawLine(p, 0, 15);
    gridCtx.fillText(formatNumber(x), p.x, 20);
  }

  gridCtx.textAlign = 'left';
  gridCtx.textBaseline = 'middle';

  for (let y of generateTicks(top, bottom, spacing, 5)) {
    const p = complexToScreen(left, y);
    drawLine(p, 15, 0);
    gridCtx.fillText(formatNumber(y), 20, p.y);
  }

  gridCtx.stroke();
}

function drawOverlay() {
  overlayCtx.clearRect(0, 0, width, height);
  overlayCtx.fillStyle = 'white';
  overlayCtx.font = '14px sans-serif';
  overlayCtx.fillText(`Zoom: ${(1/PARAMS.zoom).toFixed(4)}`, 10, 20);
  overlayCtx.fillText(`Offset: (${PARAMS.offsetX.toFixed(2)}, ${PARAMS.offsetY.toFixed(2)})`, 10, 40);
  overlayCtx.fillText(`C: ${PARAMS.uC_re.toFixed(2)}+${PARAMS.uC_im.toFixed(2)}i`, 10, 60);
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
    drawGrid();
    drawOverlay();
    requestAnimationFrame(animate);
}
animate();

// todo
// dirtyなときだけ描画
