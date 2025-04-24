import * as THREE from 'three';
import {Pane} from 'tweakpane';
import juliaFrag from './julia.frag?raw';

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
    uC_re: -0.8,
    uC_im: 0.156,
};
const pane = new Pane();
pane.addBinding(PARAMS, 'uC_re', { min: -1, max: 1, step: 0.01 });
pane.addBinding(PARAMS, 'uC_im', { min: -1, max: 1, step: 0.01 });

// === ShaderMaterial ===
const material = new THREE.ShaderMaterial({
    vertexShader: `void main() { gl_Position = vec4(position, 1.0); }`,
    fragmentShader: juliaFrag,
    uniforms: {
        uResolution: { value: new THREE.Vector2(width, height) },
        uZoom: { value: PARAMS.zoom },
        uC: {value: new THREE.Vector2(PARAMS.uC_re, PARAMS.uC_im)},
        uMaxIter: {value: 100},
        uThreshold: {value: 2.0},
        uOffset: { value: new THREE.Vector2(PARAMS.offsetX, PARAMS.offsetY) },
    }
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
function drawOverlay() {
  overlayCtx.clearRect(0, 0, width, height);
  overlayCtx.fillStyle = 'white';
  overlayCtx.font = '14px sans-serif';
  overlayCtx.fillText(`Zoom: ${PARAMS.zoom.toFixed(2)}`, 10, 20);
  overlayCtx.fillText(`Offset: (${PARAMS.offsetX.toFixed(2)}, ${PARAMS.offsetY.toFixed(2)})`, 10, 40);
    overlayCtx.fillText(`C: ${PARAMS.uC_re.toFixed(2)}+${PARAMS.uC_im.toFixed(2)}i`, 10, 60);

  const spacing = 0.1 * PARAMS.zoom;
  overlayCtx.strokeStyle = 'rgba(255,255,255,0.2)';
  overlayCtx.beginPath();

  overlayCtx.font = '10px monospace';
  overlayCtx.fillStyle = 'rgba(255,255,255,0.5)';
  overlayCtx.textAlign = 'center';
  overlayCtx.textBaseline = 'top';

  for (let x = -1; x <= 1; x += spacing) {
    const px = (x - PARAMS.offsetX) / PARAMS.zoom * width / 2 + width / 2;
    overlayCtx.moveTo(px, 0);
    overlayCtx.lineTo(px, height);
    if (px > 0 && px < width) {
      overlayCtx.fillText(x.toFixed(2), px, 2);
    }
  }

  overlayCtx.textAlign = 'left';
  overlayCtx.textBaseline = 'middle';

  for (let y = -1; y <= 1; y += spacing) {
    const py = (y - PARAMS.offsetY) / PARAMS.zoom * height / 2 + height / 2;
    overlayCtx.moveTo(0, py);
    overlayCtx.lineTo(width, py);
    if (py > 0 && py < height) {
      overlayCtx.fillText(y.toFixed(2), 2, py);
    }
  }

  overlayCtx.stroke();
}

// === Animate ===
function animate() {
    material.uniforms.uZoom.value = PARAMS.zoom;
    material.uniforms.uOffset.value.set(PARAMS.offsetX, PARAMS.offsetY);
    material.uniforms.uC.value.set(PARAMS.uC_re, PARAMS.uC_im);
    renderer.render(scene, camera);
    drawOverlay();
    requestAnimationFrame(animate);
}
animate();
