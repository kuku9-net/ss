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

vec4 A_and_D_2(float a, vec2 z){
  vec2 A = a * (1. - 2.*a) * c_mul(c_mul(uM, uM), c_mul(z, z))
    - c_mul(uM + ONE, (1. - 2.*a) * c_mul(uM, z) + ONE);

  vec2 alpha = ONE + (1. - a) * c_mul(uM, z);
  vec2 beta = alpha + (c_mul3(c_mul(uM, uM),
                              (1. - a) * z,
                              (ONE - a * z)));
  vec2 D = c_mul(alpha, beta);

  return vec4(A.x, A.y, D.x, D.y);
}

vec4 A_and_D_3(float a, vec2 z){
  vec2 N2 = c_mul((ONE - a * z), (ONE + (1.-a)*c_mul(uM, z) - a * c_mul3(uM, z, (ONE - a * z))));
  vec2 alpha = ONE + (1. - a) * c_mul(uM, z);
  vec2 beta = alpha + (c_mul3(c_mul(uM, uM), (1. - a) * z, (ONE - a * z)));
  vec2 D2 = c_mul(alpha, beta);
  vec2 A2 = a * (1. - 2.*a) * c_mul(c_mul(uM, uM), c_mul(z, z))
    - c_mul(uM + ONE, (1. - 2.*a) * c_mul(uM, z) + ONE);
  vec2 uM2 = c_mul(uM, uM);
  vec2 uM3 = c_mul(uM, uM2);
  vec2 uM4 = c_mul(uM, uM3);

  vec2 N3 = c_mul(N2, (D2 - a * c_mul3(uM2, z, N2)));
  vec2 D3 = c_mul(D2, (D2 + (1.-a) * c_mul3(uM3, z, N2)));

  vec2 A3a = 2. * ONE - uM + (1.-a) * c_mul(uM, z);
  vec2 XA2 = c_mul(uM, A2) - uM + ONE;
  vec2 Xz = c_mul(uM, z) - uM + ONE;
  //vec2 A3 = - c_mul3(uM4, N2, N2) + c_mul(c_mul(uM2, A3a),c_mul(N2, A2)) - c_mul(XA2, XA2);
  vec2 A3 = - c_mul3(uM4, N2, N2) + c_mul(c_mul(uM2, A3a),c_mul(N2, A2)) - c_mul3(Xz, A2, A2);

  return vec4(A3.x, A3.y, D3.x, D3.y);
}

vec4 A_and_D_22(float a, vec2 z){
  vec2 N2 = c_mul((ONE - a * z), (ONE + (1.-a)*c_mul(uM, z) - a * c_mul3(uM, z, (ONE - a * z))));

  vec2 alpha = ONE + (1. - a) * c_mul(uM, z);
  vec2 beta = alpha + (c_mul3(c_mul(uM, uM),
                              (1. - a) * z,
                              (ONE - a * z)));
  vec2 D2 = c_mul(alpha, beta);
  vec2 X = c_mul(uM, z) - uM + ONE;
  vec2 A2 = c_div(c_mul(c_mul(uM, uM), N2) - D2, X);
  vec2 TA2 = a * (1. - 2.*a) * c_mul(c_mul(uM, uM), c_mul(z, z))
    - c_mul(uM + ONE, (1. - 2.*a) * c_mul(uM, z) + ONE);

  return vec4(A2.x, A2.y, D2.x, D2.y);
}

vec4 A_and_D_a(float a, vec2 z){
     if(uN > 2){
        //return A_and_D(uN, a, z);
        return A_and_D_22(a, z);
     }else{
        // return A_and_D_2(a, z);
        return A_and_D_3(a, z);
     }
}

void draw_f_n(vec2 uv){
  vec2 fz = f_n(uN, uv);

  float hue = atan(fz.y, fz.x) / (2.0 * 3.14159265359) + 0.5;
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

float logSmoothFadeI(float x) {
  float pMin = uScale.x;
  float pMax = uScale.y;

  float logX = log(x) / log(10.0); // log10(x)
  float t = (logX - pMin) / (pMax - pMin);
  return roundToStep(smoothstep(0.0, 1.0, t), 0.1);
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
  // vec4 AD = A_and_D(uN, a, uv);
  vec4 AD = A_and_D_a(a, uv);
  vec2 A = AD.xy;
  vec2 D = AD.zw;
  vec3 red = vec3(1., 0., 0.);
  vec3 blue = vec3(0., 0., 1.);

  if(isLeft){
    gl_FragColor = add_color(colorNorm(red, A), colorNorm(blue, D));
    //gl_FragColor = add_color(colorNorm(red, AD_a.xy), colorNorm(blue, AD_a.zw));
    //gl_FragColor = add_color(colorNorm(red, AD_a.xy), colorNorm(blue, A));
    //gl_FragColor = vec4(colorNorm(red, AD.xy - AD_a.xy), colorNorm(red, AD.xy - AD_a.xy).x);
    //gl_FragColor = vec4(colorNorm(red, A), colorNorm(red, A).x);
    //gl_FragColor = vec4(colorNorm(red, AD.xy), colorNorm(red, AD.xy).x);
    /*
    float e = length(AD.xy);
    gl_FragColor = vec4(red, e);
    */
  }else{
    gl_FragColor = add_color(colorPhase(red, A), colorPhase(blue, D));
  }
}

float checkRange(float a, float b, float c) {
    return float(a >= b - c && a <= b + c);
}

vec4 checkColor(vec2 a, vec2 v){
  return vec4(checkRange(a.x, v.x, 1e-4), checkRange(a.y, v.y, 1e-4), 0.0, 1.0);
}

vec4 check(float a, vec2 uM, vec2 z, vec2 v){
  vec2 N2 = c_mul((ONE - a * z), (ONE + (1.-a)*c_mul(uM, z) - a * c_mul3(uM, z, (ONE - a * z))));

  vec2 alpha = ONE + (1. - a) * c_mul(uM, z);
  vec2 beta = alpha + (c_mul3(c_mul(uM, uM),
                              (1. - a) * z,
                              (ONE - a * z)));
  vec2 D2 = c_mul(alpha, beta);
  vec2 X = c_mul(uM, z) - uM + ONE;
  vec2 A2 = c_div(c_mul(c_mul(uM, uM), N2) - D2, X);
  vec2 TA2 = a * (1. - 2.*a) * c_mul(c_mul(uM, uM), c_mul(z, z))
    - c_mul(uM + ONE, (1. - 2.*a) * c_mul(uM, z) + ONE);

  return checkColor(N2, v);
}

void main() {
    vec2 uv = (gl_FragCoord.xy / uResolution.xy) * 2.0 - 1.0;
    uv.x *= uResolution.x / uResolution.y;
    uv *= uZoom; /* sin(0.01 * uTime) + 1.0; */
    uv += uOffset;
    draw_A_D(uv, isLeft);
    //gl_FragColor = check(0.0,vec2(0.5, 0.0), vec2(0.8, 0.2), vec2(1.4, 0.1));
}
