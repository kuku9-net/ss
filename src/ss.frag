uniform vec2 uResolution;
uniform float uTime;

uniform float a;
uniform vec2 uM;
uniform int uN;
uniform vec2 uScale;
uniform vec2 uOffset;
uniform float uZoom;
uniform bool isLeft;
uniform float uThreshold;

const int TrueMaxN = 10;
const vec2 ONE = vec2(1.0, 0.0);

// 複素数の掛け算: (a + bi)(c + di)
vec2 c_mul(vec2 a, vec2 b) {
    return vec2(
        a.x * b.x - a.y * b.y,
        a.x * b.y + a.y * b.x
    );
}
vec2 c_mul3(vec2 a, vec2 b, vec2 c) {
  return c_mul(a, c_mul(b, c));
}

// 複素数の除算: a / b
vec2 c_div(vec2 a, vec2 b) {
    float denom = b.x * b.x + b.y * b.y;
    return vec2(
        (a.x * b.x + a.y * b.y) / denom,
        (a.y * b.x - a.x * b.y) / denom
    );
}

// 複素数の絶対値 |z|
float c_abs(vec2 z) {
    return length(z);
}

vec3 hsv2rgb(vec3 c) {
    vec3 rgb = clamp( abs(mod(c.x * 6.0 + vec3(0.0,4.0,2.0), 6.0) - 3.0) - 1.0,
                      0.0,
                      1.0 );
    rgb = rgb * rgb * (3.0 - 2.0 * rgb); // smoothstep
    return c.z * mix(vec3(1.0), rgb, c.y);
}

vec2 f(vec2 z){
  vec2 numerator = c_mul3(uM, z, (ONE - a * z));
  vec2 denominator = (ONE + c_mul(uM, (ONE - a) * z));
  return  c_div(numerator, denominator) ;
}

vec2 f_n(int n, vec2 z){
  vec2 z2 = z;
  for(int i = 0; i < TrueMaxN; i++){
    if(i >= n){
      return z2;
    }else{
      z2 = f(z2);
    }
  }
}

vec2 test(vec2 z, float n){
    vec2 i = vec2(0.0, 1.0);

    vec2 numerator = c_mul((z - ONE * pow(a, n)), (z + ONE));
    vec2 denominator = z - uM.x*i * pow(a, n) - ONE * pow(a, n);

    return c_div(numerator, denominator);
}

vec4 A_and_D(int n, float a, vec2 z){
  vec2 F = f_n(n, z);
  vec2 alpha = ONE - a * F;
  vec2 beta = ONE + (1. - a) * c_mul(uM, F);
  vec2 gamma = c_mul(uM, z) - uM + ONE;

  vec2 A = c_mul3(uM, F, alpha) - c_mul(beta, z);
  vec2 D = c_mul3(beta, z, gamma);

  return vec4(A.x, A.y, D.x, D.y);
  /*
  vec2 A = test(z, 1.0);
  vec2 D = test(z, 3.0);
  return vec4(A.x, A.y, D.x, D.y);
  */
}

vec4 A_and_D2(float a, vec2 z){
  vec2 A = a * (1. - 2.*a) * c_mul(c_mul(uM, uM), c_mul(z, z))
    - c_mul(uM + ONE, (1. - 2.*a) * c_mul(uM, z) + ONE);

  vec2 alpha = ONE + (1. - a) * c_mul(uM, z);
  vec2 beta = alpha + (c_mul3(c_mul(uM, uM),
                              (1. - a) * z,
                              (ONE - a * z)));
  vec2 D = c_mul(alpha, beta);

  return vec4(A.x, A.y, D.x, D.y);
}

void draw_f_n(vec2 uv){
  vec2 fz = f_n(uN, uv);

  // 偏角（arg）→ [-π, π] → [0, 1] に正規化
  float hue = atan(fz.y, fz.x) / (2.0 * 3.14159265359) + 0.5;

  // 絶対値（大きいと発散）→ logスケールで輝度を調整
  float mag = length(fz);
  float brightness = log(1.0 + mag) * 0.5;

  vec3 rgb = hsv2rgb(vec3(hue, 1.0, brightness));

  gl_FragColor = vec4(rgb, 1.0);
}

const vec3 backgroundColor = vec3(0.);

float roundToStep(float t, float step) {
    return round(t / step) * step;
}

float logSmoothFade(float x) {
  float pMin = uScale.x;
  float pMax = uScale.y;

  float logX = log(x) / log(10.0); // log10(x)
  float t = (logX - pMin) / (pMax - pMin);
  return roundToStep(1.0 - smoothstep(0.0, 1.0, t), 0.1);
}

vec3 colorNorm(vec3 frontColor, vec2 v){
  float a = length(v);
  //float brightness = 1. - smoothstep(0.0, uThreshold, a);
  //float brightness = log(max(a, 0.) + 1.0);
  float brightness = logSmoothFade(a);
  //float brightness = log(1.0 + a) * 0.5;
  vec3 rgb = mix(backgroundColor, frontColor, brightness);
  return rgb;
}

vec3 colorPhase(vec3 frontColor, vec2 v){
  // 偏角（arg）→ [-π, π] → [0, 1] に正規化
  //float hue = atan(v.y, v.x) / (2.0 * 3.14159265359) + 0.5;
  float hue = sin(atan(v.y, v.x)) * 0.5 + 0.5;
  vec3 rgb = mix(backgroundColor, frontColor, hue);
  return rgb;
}

vec4 add_color(vec3 a, vec3 b){
  return vec4(a + b, 0.5 * (a.x + a.y + a.z + b.x + b.y + b.z));
}

void draw_A_D(vec2 uv, bool isLeft){
  //vec4 AD = A_and_D(uN, a, uv);
  vec4 AD = A_and_D2(a, uv);
  vec2 A = AD.xy;
  vec2 D = AD.zw;
  vec3 red = vec3(1., 0., 0.);
  vec3 blue = vec3(0., 0., 1.);

  if(isLeft){
    gl_FragColor = add_color(colorNorm(red, A), colorNorm(blue, D));
  }else{
    gl_FragColor = add_color(colorPhase(red, A), colorPhase(blue, D));
  }
}


void main() {
    vec2 uv = (gl_FragCoord.xy / uResolution.xy) * 2.0 - 1.0;
    uv.x *= uResolution.x / uResolution.y;
    uv *= uZoom; /* sin(0.01 * uTime) + 1.0; */
    uv += uOffset;
    draw_A_D(uv, isLeft);
}
