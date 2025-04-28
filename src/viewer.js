import * as THREE from 'three';
import {Pane} from 'tweakpane';
import * as tracker from './tracker.js';
import {drawGrid} from './grid.js';
import {drawOverlay} from './overlay.js';

export function Viewer(leftContainer, rightContainer, params){
    const {paramConfig} = params;
    // fixme: leftとrightでサイズが同じと想定している
    const containerWidth = leftContainer.clientWidth;
    const containerHeight = leftContainer.clientHeight;

    let viewParams = tracker.create ({
        zoom: 1.0,
        offsetX: 0.0,
        offsetY: 0.0,
        uScaleMin: -5,
        uScaleMax: 1,
        showPhase: true,
    });
    let variables = tracker.create({});

    const pane = new Pane();
    const uniformsLR = [true, false].map((isLeft) => {
        return {
            isLeft: {value: isLeft},
            uScale: { value: new THREE.Vector2(viewParams.uScaleMin, viewParams.uScaleMax)},
            uResolution: { value: new THREE.Vector2(containerWidth, containerHeight) },
            uZoom: { value: viewParams.zoom },
            uOffset: { value: new THREE.Vector2(viewParams.offsetX, viewParams.offsetY) },
        }
    });

    for(const k in paramConfig){
        const {label, type, initial, range} = paramConfig[k];
        if(type === "complex"){
            uniformsLR.forEach((uniforms) => {uniforms[k] = {value: new THREE.Vector2(initial[0], initial[1])}});
            variables[k + "_re"] = initial[0];
            pane.addBinding(variables, k + '_re',
                { label: label + ".re", min: range[0][0], max: range[0][1], step: range[0][2] });
            variables[k + "_im"] = initial[1];
            pane.addBinding(variables, k + '_im',
                { label: label + ".im", min: range[1][0], max: range[1][1], step: range[1][2] });
        }else{
            uniformsLR.forEach((uniforms) => {uniforms[k] = {value: initial};});
            variables[k] = initial;
            pane.addBinding(variables, k,
                { label: label, min: range[0], max: range[1], step: range[2] });
        }
    }

    const btn = pane.addButton({
        title: 'toggle phase'
    });

    btn.on('click', () => {
        // containerのサイズ変更によってPanel側で処理を変える
        if(rightContainer.style.display === "none"){
            rightContainer.style.display = "block";
            rightContainer.style.flex = "1";
        }else{
            rightContainer.style.display = "none";
            rightContainer.style.flex = "0";
        }
    });

    pane.addBinding(viewParams, "uScaleMin", {label: "10^min", min: -20, max: -1, step: 1})
    pane.addBinding(viewParams, "uScaleMax", {label: "10^max", min: -4, max: 5, step: 1})

    const viewState = {paramConfig, containerWidth, containerHeight, viewParams, variables};

    const leftAnimate = Panel(leftContainer, uniformsLR[0], params.fragment, viewState);
    const rightAnimate = Panel(rightContainer, uniformsLR[1], params.fragment, viewState);

    function animate(){
        leftAnimate();
        rightAnimate();
        viewParams.resetDirty()
        variables.resetDirty()
        requestAnimationFrame(animate);
    }
    animate();
}

function resetCanvasSize(container){
    const threeCanvas = container.querySelector('.threeCanvas');
    const gridCanvas = container.querySelector('.gridCanvas');
    const overlayCanvas = container.querySelector('.overlayCanvas');

    for(const c of [threeCanvas, gridCanvas, overlayCanvas]){
        c.width = container.clientWidth;
        c.height = container.clientHeight;
    }

    return {threeCanvas, gridCanvas, overlayCanvas};
}

export function Panel(container, uniforms, fragment, viewState){
    const {paramConfig, viewParams, variables} = viewState
    container.innerHTML = `<canvas class="threeCanvas"></canvas>
    <canvas class="gridCanvas"></canvas>
    <canvas class="overlayCanvas"></canvas>`

    const {threeCanvas, gridCanvas, overlayCanvas} = resetCanvasSize(container);
    const gridCtx = gridCanvas.getContext('2d');
    const overlayCtx = overlayCanvas.getContext('2d');

    const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas });
    let isHidden = true;
    const observer = new ResizeObserver(entries => {
        for (const entry of entries) {
            const { width, height } = entry.contentRect;
            if(width){
                resetCanvasSize(container);
                renderer.setSize(width, height);
                material.uniforms.uResolution.value.set(width, height);
                isHidden = false;
                viewParams.setDirty(); // to redraw
                variables.setDirty();  // to redraw
            }else{
                isHidden = true;
            }
        }
    });
    observer.observe(container);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const scene = new THREE.Scene();
    const quad = new THREE.PlaneGeometry(2, 2);

    const material = new THREE.ShaderMaterial({
        vertexShader: `void main() { gl_Position = vec4(position, 1.0); }`,
        fragmentShader: fragment,
        uniforms: uniforms
    });
    scene.add(new THREE.Mesh(quad, material));

    overlayCanvas.addEventListener('mousemove', (e) => {
        if(e.buttons === 1){
            const dx = e.movementX * viewParams.zoom / 400;
            const dy = e.movementY * viewParams.zoom / 400;
            viewParams.offsetX -= dx;
            viewParams.offsetY += dy;
        }
    });

    overlayCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 1.1 : 0.9;
        viewParams.zoom *= delta;
    });

    function animate() {
        if(isHidden) return false;
        if(viewParams.isDirty || variables.isDirty){
            material.uniforms.uZoom.value = viewParams.zoom;
            material.uniforms.uOffset.value.set(viewParams.offsetX, viewParams.offsetY);
            material.uniforms.uScale.value.set(viewParams.uScaleMin, viewParams.uScaleMax);
            for(const k in paramConfig){
                const {type} = paramConfig[k];
                if(type === "complex"){
                    material.uniforms[k].value.set(
                        variables[k + "_re"],
                        variables[k + "_im"]);
                }else{
                    material.uniforms[k].value = variables[k];
                }
            }
            renderer.render(scene, camera);
            if(material.uniforms.isLeft.value){
                drawOverlay(overlayCtx, viewState);
            }
        }

        if(viewParams.isDirty){
            drawGrid(gridCtx, viewState);
        }
        return true;
    }

    return animate;
}
