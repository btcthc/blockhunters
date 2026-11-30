// Лёгкий анимированный фон (свой шейдер по мотивам бесплатных превью scrollshaders, 30.11): неоновое «северное сияние»
// cyan/magenta/violet + перспективная сетка. Рисуется в 1/4 разрешения и растягивается CSS — доли миллисекунды на кадр.
// Сам выключается: prefers-reduced-motion, слабый телефон (мир < 45 к/с), скрытый холст. ?bg=0 — выключить.
const FS = `precision mediump float;
uniform vec2 R; uniform float T; uniform float M;
void main(){
  vec2 uv = gl_FragCoord.xy / R; vec2 p = uv * 2.0 - 1.0; p.x *= R.x / R.y;
  float t = T * 0.25;
  // сияние: три волны
  float a = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.35 + 0.18 * fi + 0.12 * sin(p.x * (1.3 + fi * 0.4) + t * (1.0 + fi * 0.3)) + 0.05 * sin(p.x * 3.7 - t * 1.7 + fi);
    a += 0.016 / abs(uv.y - y + 0.02 * sin(t + fi)) ;
  }
  vec3 cy = vec3(0.0, 0.94, 1.0), mg = vec3(1.0, 0.17, 0.84), vi = vec3(0.42, 0.17, 1.0);
  vec3 c = mix(cy, mg, 0.5 + 0.5 * sin(p.x * 1.2 + t * 1.3)) * a * 0.55;
  // сетка у низа (синтвейв)
  float h = 0.32 - uv.y;
  if (h > 0.0) {
    float z = 0.25 / h; float gx = abs(fract(p.x * z * 0.5) - 0.5); float gz = abs(fract(z * 0.6 - T * 0.6) - 0.5);
    float g = smoothstep(0.47, 0.5, max(gx, gz)) * smoothstep(0.0, 0.25, h);
    c += mix(vi, cy, 0.4) * g * 0.9;
  }
  c += vi * 0.10 * (1.0 - uv.y);
  gl_FragColor = vec4(c * M, 1.0);
}`;
const VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

export function createBg(canvas, { scale = 0.25, isSlow = () => false } = {}) {
  const off = new URLSearchParams(location.search).get('bg') === '0' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = !off && canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { canvas.style.display = 'none'; return { start() {}, stop() {}, on: false }; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M');
  let raf = 0, t0 = performance.now(), running = false, cost = 0, n = 0, killed = false;
  function size() { const w = Math.max(32, Math.round(canvas.clientWidth * scale)), h = Math.max(32, Math.round(canvas.clientHeight * scale)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } }
  function frame(now) {
    if (!running) return;
    const a = performance.now(); size();
    gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, (now - t0) / 1000); gl.uniform1f(uM, 1.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cost += performance.now() - a; n++;
    if (n === 120) { window.__bgMs = +(cost / n).toFixed(3); if (cost / n > 2 || isSlow()) { killed = true; api.stop(); canvas.style.display = 'none'; } cost = 0; n = 0; }
    raf = requestAnimationFrame(frame);
  }
  const api = {
    on: true,
    start() { if (killed || running) return; running = true; canvas.style.display = ''; raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
  return api;
}
