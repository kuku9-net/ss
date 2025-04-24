precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uC;
uniform vec2 uOffset;
uniform float uZoom;
uniform bool uSeparation;
uniform int uMaxIter;
uniform float uThreshold;

const int TrueMaxIter = 5000;

const vec3 backgroundColor = vec3(0.);

vec3 hsv2rgb(vec3 c) {
    vec3 rgb = clamp( abs(mod(c.x * 6.0 + vec3(0.0,4.0,2.0), 6.0) - 3.0) - 1.0,
                      0.0,
                      1.0 );
    rgb = rgb * rgb * (3.0 - 2.0 * rgb); // smoothstep
    return c.z * mix(vec3(1.0), rgb, c.y);
}

vec3 colorPhase(vec2 v){
  // 偏角（arg）→ [-π, π] → [0, 1] に正規化
  float hue = atan(v.y, v.x) / (2.0 * 3.14159265359) + 0.5;
  //float hue = sin(atan(v.y, v.x)) * 0.5 + 0.5;
  vec3 rgb = hsv2rgb(vec3(hue, 1.0, 1.0));
  return rgb;
}

void draw(vec2 uv, bool isLeft){
    vec2 z = uv;
    int last = TrueMaxIter;
    for (int i = 0; i < TrueMaxIter; i++) {
        if (i > uMaxIter){
           break;
        }
        z = vec2(
            z.x * z.x - z.y * z.y + uC.x,
            2.0 * z.x * z.y + uC.y
        );
        if (length(z) > uThreshold) {
           last = i;
           break;
        }
    }
    if(isLeft){
        gl_FragColor = vec4(vec2(float(last) / float(uMaxIter)) * vec2(1.0, 0.3), 0., 1.0);
    }else{
        gl_FragColor = vec4(colorPhase(z), 1.0);
    }
}

void main() {
  if(uSeparation){
    float screenWidth = uResolution.x * 0.5;
    bool isLeft = gl_FragCoord.x < screenWidth;
    vec2 uv = gl_FragCoord.xy;
    uv.x = mod(uv.x, screenWidth) / screenWidth;
    uv.y /= uResolution.y;
    uv = uv * 2.0 - 1.0;
    uv.x *= uResolution.x / uResolution.y;
    uv *= uZoom; /* sin(0.01 * uTime) + 1.0; */
    uv += uOffset;
    draw(uv, isLeft);
  }else{
    vec2 uv = (gl_FragCoord.xy / uResolution.xy) * 2.0 - 1.0;
    uv.x *= uResolution.x / uResolution.y;
    uv *= uZoom; /* sin(0.01 * uTime) + 1.0; */
    uv += uOffset;
    draw(uv, true);
  }
}
