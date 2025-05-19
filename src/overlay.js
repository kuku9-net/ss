const fontHeight = 20
const fontHeight2 = 30

export function drawOverlay(ctx, {containerWidth, containerHeight, paramConfig, viewParams, variables}) {
    ctx.clearRect(0, 0, containerWidth, containerHeight);
    ctx.fillStyle = 'black';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Zoom: ${(1/viewParams.zoom).toFixed(4)}`, 10, fontHeight * 1);
    ctx.fillText(`Offset: (${viewParams.offsetX.toFixed(2)}, ${viewParams.offsetY.toFixed(2)})`, 10, fontHeight * 2);

    ctx.font = '22px sans-serif';
    let y = fontHeight * 4;
    for(const k in paramConfig){
        const {label, type, show} = paramConfig[k];
        if(show){
            if(type === "complex"){
                const re = variables[k + "_re"];
                const im = variables[k + "_im"];
                ctx.fillText(`${label}: ${re.toFixed(2)}+${im.toFixed(2)}i`, 10, y);
            }else{
                const v = variables[k];
                ctx.fillText(`${label}: ${v.toFixed(2)}`, 10, y);
            }
            y += fontHeight2;
        }
    }
}
