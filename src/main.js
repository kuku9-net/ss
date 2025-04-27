import {Viewer} from './viewer.js';
import juliaFrag from './julia.frag?raw';
import ssFrag from './ss.frag?raw';

const juliaConfig = {
    uC: {
        label: "C", type: "complex", initial: [-0.8, 0.156],
        range: [[-1, 1, 1e-3], [-1, 1, 1e-3]], show: true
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

const ssConfig = {
    uN: {
        label: "n", type: "i32", initial: 2,
        range: [1, 5, 1], show:true
    },
    uM: {
        label: "μ", type: "complex", initial: [0.5, 0.0],
        range: [[-2, 2, 1e-2], [-2, 2, 1e-2]], show:true
    },
    a: {
        label: "a", type: "f32", initial: 0,
        range: [-10, 10, 1e-3], show:true
    }
}

const left = document.querySelector("#left-panel");
const right = document.querySelector("#right-panel");
//Viewer(left, right, {fragment: juliaFrag, paramConfig: juliaConfig});
Viewer(left, right, {fragment: ssFrag, paramConfig: ssConfig});
