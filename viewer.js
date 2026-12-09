// High-precision WebGL 360° Equirectangular & Little Planet Panorama Engine
class PanoramaViewer {
  constructor(canvas, imageUrl, options = {}) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: false });
    if (!this.gl) {
      throw new Error('当前浏览器不支持 WebGL');
    }

    // Camera state (radians)
    this.yaw = options.yaw ?? ((0.68 - 0.5) * Math.PI * 2);
    this.pitch = options.pitch ?? ((0.5 - 0.47) * Math.PI);
    this.fov = options.fov ?? 76; // vertical FOV degrees
    this.minFov = 28;
    this.maxFov = 115;

    // Smooth inertia & targets
    this.velYaw = 0;
    this.velPitch = 0;
    this.targetFov = this.fov;

    // Modes
    this.planetMode = false;
    this.planetMix = 0; // smoothly animated 0 -> 1
    this.autoRotate = false;
    this.filterMode = 0; // 0: dusk, 1: cyber, 2: thermal, 3: blueprint

    // Radar scan shader wave
    this.scanTime = -1;
    this.scanDuration = 2.1;
    this.scanOrigin = [0, 0, -1];

    // Fly-to animation
    this.flyAnim = null;

    // Interaction state
    this.isDragging = false;
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;
    this.pinchDist = 0;
    this.keysDown = new Set();

    // Callbacks
    this.onRender = options.onRender || null;
    this.onUserInteract = options.onUserInteract || null;
    this.onCanvasClick = options.onCanvasClick || null;
    this.onReady = options.onReady || null;

    this.textureReady = false;
    this.lastFrameTime = performance.now();

    this.initGL();
    this.loadTexture(imageUrl);
    this.bindEvents();
    this.resize();
    this.startLoop();
  }

  initGL() {
    const gl = this.gl;

    const vsSource = `
      attribute vec2 aPos;
      varying vec2 vNdc;
      void main() {
        vNdc = aPos;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      varying vec2 vNdc;

      uniform sampler2D uTex;
      uniform vec2 uTexSize;
      uniform float uAspect;
      uniform float uTanHalfFov;
      uniform vec3 uForward;
      uniform vec3 uRight;
      uniform vec3 uUp;
      uniform float uPlanetMix;
      uniform int uFilter;
      uniform float uTime;
      uniform float uScanProgress;
      uniform vec3 uScanOrigin;

      const float PI = 3.14159265359;
      const float TWO_PI = 6.28318530718;

      vec2 dirToUv(vec3 d) {
        float lon = atan(d.x, -d.z);
        float lat = asin(clamp(d.y, -1.0, 1.0));
        return vec2(fract(0.5 + lon / TWO_PI), clamp(0.5 - lat / PI, 0.001, 0.999));
      }

      // 16-tap Bicubic Catmull-Rom texture sampling (eliminates bilinear blur/blockiness)
      vec4 cubicWeights(float v) {
        vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
        vec4 s = n * n * n;
        float x = s.x;
        float y = s.y - 4.0 * s.x;
        float z = s.z - 4.0 * s.y + 6.0 * s.x;
        float w = 6.0 - x - y - z;
        return vec4(x, y, z, w) * (1.0 / 6.0);
      }

      vec3 sampleBicubic(vec2 uv) {
        vec2 texCoords = uv * uTexSize - 0.5;
        vec2 fxy = fract(texCoords);
        texCoords -= fxy;

        vec4 xcubic = cubicWeights(fxy.x);
        vec4 ycubic = cubicWeights(fxy.y);

        vec4 c = texCoords.xxyy + vec2(-0.5, 1.5).xyxy;
        vec4 s = vec4(xcubic.xz + xcubic.yw, ycubic.xz + ycubic.yw);
        vec4 offset = c + vec4(xcubic.yw, ycubic.yw) / s;
        offset *= 1.0 / uTexSize.xxyy;

        vec3 sample0 = texture2D(uTex, vec2(fract(offset.x), clamp(offset.z, 0.0005, 0.9995))).rgb;
        vec3 sample1 = texture2D(uTex, vec2(fract(offset.y), clamp(offset.z, 0.0005, 0.9995))).rgb;
        vec3 sample2 = texture2D(uTex, vec2(fract(offset.x), clamp(offset.w, 0.0005, 0.9995))).rgb;
        vec3 sample3 = texture2D(uTex, vec2(fract(offset.y), clamp(offset.w, 0.0005, 0.9995))).rgb;

        float sx = s.x / (s.x + s.y);
        float sy = s.z / (s.z + s.w);
        return mix(mix(sample3, sample2, sx), mix(sample1, sample0, sx), sy);
      }

      // Contrast-Adaptive Sharpening (CAS) tuned to source resolution
      vec3 sampleSharp(vec2 uv) {
        vec2 px = 1.0 / uTexSize;
        vec3 c = sampleBicubic(uv);
        vec3 n = texture2D(uTex, vec2(uv.x, clamp(uv.y - px.y, 0.0005, 0.9995))).rgb;
        vec3 s = texture2D(uTex, vec2(uv.x, clamp(uv.y + px.y, 0.0005, 0.9995))).rgb;
        vec3 e = texture2D(uTex, vec2(fract(uv.x + px.x), uv.y)).rgb;
        vec3 w = texture2D(uTex, vec2(fract(uv.x - px.x), uv.y)).rgb;

        vec3 minC = min(c, min(min(n, s), min(e, w)));
        vec3 maxC = max(c, max(max(n, s), max(e, w)));
        // Stronger adaptive sharpening for low-res sources, gentle crispness for 4K+ sources
        float resFactor = clamp(2400.0 / max(uTexSize.x, 512.0), 0.32, 0.92);
        vec3 amp = clamp(min(minC, 1.0 - maxC) / max(maxC, vec3(0.001)), 0.0, 1.0);
        vec3 weight = -sqrt(amp) * (0.22 * resFactor);
        vec3 res = (c + (n + s + e + w) * weight) / (1.0 + 4.0 * weight);
        return clamp(res, 0.0, 1.0);
      }

      float luma(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      vec3 thermalPalette(float t) {
        vec3 c0 = vec3(0.03, 0.04, 0.16);
        vec3 c1 = vec3(0.16, 0.10, 0.50);
        vec3 c2 = vec3(0.75, 0.12, 0.38);
        vec3 c3 = vec3(0.98, 0.56, 0.10);
        vec3 c4 = vec3(1.00, 0.96, 0.78);
        if (t < 0.25) return mix(c0, c1, t / 0.25);
        if (t < 0.55) return mix(c1, c2, (t - 0.25) / 0.30);
        if (t < 0.82) return mix(c2, c3, (t - 0.55) / 0.27);
        return mix(c3, c4, (t - 0.82) / 0.18);
      }

      void main() {
        // Rectilinear perspective ray
        vec3 perspRay = normalize(
          uForward +
          uRight * (vNdc.x * uAspect * uTanHalfFov) +
          uUp * (vNdc.y * uTanHalfFov)
        );

        // Stereographic (Little Planet) ray
        float stereoScale = 1.48 * uTanHalfFov;
        float px = vNdc.x * uAspect * stereoScale;
        float py = vNdc.y * stereoScale;
        float r2 = px * px + py * py;
        float denom = 1.0 + r2;
        vec3 localStereo = vec3(2.0 * px / denom, 2.0 * py / denom, (1.0 - r2) / denom);
        vec3 stereoRay = normalize(
          uRight * localStereo.x +
          uUp * localStereo.y +
          uForward * localStereo.z
        );

        vec3 ray = normalize(mix(perspRay, stereoRay, uPlanetMix));
        vec2 uv = dirToUv(ray);
        vec3 col = sampleSharp(uv);

        // Visual Filters
        if (uFilter == 1) {
          // Cyber Neon Grade
          float lum = luma(col);
          vec3 shadowTint = vec3(0.05, 0.22, 0.36);
          vec3 midTint = vec3(0.68, 0.24, 0.78);
          vec3 highTint = vec3(1.00, 0.68, 0.32);
          vec3 graded = mix(shadowTint, midTint, smoothstep(0.12, 0.55, lum));
          graded = mix(graded, highTint, smoothstep(0.55, 0.92, lum));
          col = mix(col, graded * 1.15, 0.48);
          col = pow(col, vec3(0.94));
          col.b += 0.06 * (1.0 - lum);
        } else if (uFilter == 2) {
          // Thermal Scan
          float lum = clamp(pow(luma(col), 0.92), 0.0, 1.0);
          col = thermalPalette(lum);
          float scanline = 0.94 + 0.06 * sin(gl_FragCoord.y * 1.4 + uTime * 4.0);
          col *= scanline;
        } else if (uFilter == 3) {
          // Architectural Blueprint with Sobel edges
          vec2 stepUv = 1.2 / uTexSize;
          float tl = luma(texture2D(uTex, vec2(fract(uv.x - stepUv.x), clamp(uv.y - stepUv.y, 0.001, 0.999))).rgb);
          float tc = luma(texture2D(uTex, vec2(uv.x, clamp(uv.y - stepUv.y, 0.001, 0.999))).rgb);
          float tr = luma(texture2D(uTex, vec2(fract(uv.x + stepUv.x), clamp(uv.y - stepUv.y, 0.001, 0.999))).rgb);
          float ml = luma(texture2D(uTex, vec2(fract(uv.x - stepUv.x), uv.y)).rgb);
          float mr = luma(texture2D(uTex, vec2(fract(uv.x + stepUv.x), uv.y)).rgb);
          float bl = luma(texture2D(uTex, vec2(fract(uv.x - stepUv.x), clamp(uv.y + stepUv.y, 0.001, 0.999))).rgb);
          float bc = luma(texture2D(uTex, vec2(uv.x, clamp(uv.y + stepUv.y, 0.001, 0.999))).rgb);
          float br = luma(texture2D(uTex, vec2(fract(uv.x + stepUv.x), clamp(uv.y + stepUv.y, 0.001, 0.999))).rgb);
          float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
          float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
          float edge = clamp(length(vec2(gx, gy)) * 2.4, 0.0, 1.0);
          float baseLum = luma(col);
          vec3 navy = mix(vec3(0.03, 0.08, 0.18), vec3(0.08, 0.22, 0.42), baseLum);
          col = mix(navy, vec3(0.38, 0.86, 1.0), edge);
          // Subtle spherical blueprint grid
          float lonGrid = abs(fract(uv.x * 36.0) - 0.5);
          float latGrid = abs(fract(uv.y * 18.0) - 0.5);
          float grid = smoothstep(0.47, 0.5, max(lonGrid, latGrid));
          col += vec3(0.12, 0.42, 0.65) * grid * 0.35;
        }

        // 3D Spherical Radar Scan Wave
        if (uScanProgress >= 0.0 && uScanProgress <= 1.0) {
          float angle = acos(clamp(dot(ray, uScanOrigin), -1.0, 1.0)); // 0..PI
          float waveFront = uScanProgress * PI * 1.12;
          float dist = waveFront - angle;
          if (dist > 0.0 && dist < 0.34) {
            float band = exp(-dist * 10.5);
            float lonLine = smoothstep(0.45, 0.5, abs(fract(uv.x * 48.0) - 0.5));
            float latLine = smoothstep(0.45, 0.5, abs(fract(uv.y * 24.0) - 0.5));
            float grid = max(lonLine, latLine);
            float fade = 1.0 - smoothstep(0.75, 1.0, uScanProgress);
            vec3 scanCol = mix(vec3(0.22, 0.78, 1.0), vec3(0.98, 0.72, 0.35), grid * 0.45);
            col += scanCol * (band * 0.58 + grid * band * 0.65) * fade;
          }
        }

        // Subtle vignette for atmospheric depth
        float vig = 1.0 - dot(vNdc * 0.42, vNdc * 0.42);
        col *= mix(0.86, 1.02, clamp(vig, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh));
      }
      return sh;
    };

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    this.program = program;

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    this.uniforms = {
      uTex: gl.getUniformLocation(program, 'uTex'),
      uTexSize: gl.getUniformLocation(program, 'uTexSize'),
      uAspect: gl.getUniformLocation(program, 'uAspect'),
      uTanHalfFov: gl.getUniformLocation(program, 'uTanHalfFov'),
      uForward: gl.getUniformLocation(program, 'uForward'),
      uRight: gl.getUniformLocation(program, 'uRight'),
      uUp: gl.getUniformLocation(program, 'uUp'),
      uPlanetMix: gl.getUniformLocation(program, 'uPlanetMix'),
      uFilter: gl.getUniformLocation(program, 'uFilter'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uScanProgress: gl.getUniformLocation(program, 'uScanProgress'),
      uScanOrigin: gl.getUniformLocation(program, 'uScanOrigin')
    };
  }

  loadTexture(url, onLoaded = null) {
    const gl = this.gl;
    if (!this.texture) {
      this.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 18, 32, 255]));
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      let source = img;
      let w = img.naturalWidth || 1024;
      let h = img.naturalHeight || 512;

      // Safely fit within GPU MAX_TEXTURE_SIZE only if image exceeds hardware limit
      if (w > maxTex || h > maxTex) {
        const scale = Math.min(maxTex / w, maxTex / h);
        const off = document.createElement('canvas');
        off.width = Math.floor(w * scale);
        off.height = Math.floor(h * scale);
        const ctx = off.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, off.width, off.height);
        source = off;
        w = off.width;
        h = off.height;
      }

      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform2f(this.uniforms.uTexSize, w, h);
      this.textureSize = { width: w, height: h };
      this.textureReady = true;
      if (onLoaded) onLoaded(this.textureSize);
      if (this.onReady) this.onReady(this.textureSize);
    };
    img.src = url;
  }

  getCameraBasis() {
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    const forward = [sy * cp, sp, -cy * cp];
    const right = [cy, 0, sy];
    const up = [-sy * sp, cp, cy * sp];
    return { forward, right, up };
  }

  static uvToDir(u, v) {
    const lon = (u - 0.5) * Math.PI * 2;
    const lat = (0.5 - v) * Math.PI;
    const cl = Math.cos(lat);
    return [Math.sin(lon) * cl, Math.sin(lat), -Math.cos(lon) * cl];
  }

  static uvToAngles(u, v) {
    return {
      yaw: (u - 0.5) * Math.PI * 2,
      pitch: (0.5 - v) * Math.PI
    };
  }

  static dirToUv(dir) {
    const lon = Math.atan2(dir[0], -dir[2]);
    const lat = Math.asin(Math.max(-1, Math.min(1, dir[1])));
    let u = 0.5 + lon / (Math.PI * 2);
    u = ((u % 1) + 1) % 1;
    const v = Math.max(0.001, Math.min(0.999, 0.5 - lat / Math.PI));
    return { u, v };
  }

  // Project a 3D unit vector on the sphere to CSS pixel coordinates
  projectDir(dir) {
    const { forward, right, up } = this.getCameraBasis();
    const aspect = this.width / Math.max(1, this.height);
    const tanHalfFov = Math.tan((this.fov * Math.PI) / 360);

    const dotF = dir[0] * forward[0] + dir[1] * forward[1] + dir[2] * forward[2];
    const dotR = dir[0] * right[0] + dir[1] * right[1] + dir[2] * right[2];
    const dotU = dir[0] * up[0] + dir[1] * up[1] + dir[2] * up[2];

    if (this.planetMix < 0.5) {
      if (dotF <= 0.08) return { visible: false, x: -999, y: -999 };
      const ndcX = dotR / (dotF * aspect * tanHalfFov);
      const ndcY = dotU / (dotF * tanHalfFov);
      const visible = Math.abs(ndcX) <= 1.25 && Math.abs(ndcY) <= 1.25;
      return {
        visible,
        x: (ndcX * 0.5 + 0.5) * this.width,
        y: (0.5 - ndcY * 0.5) * this.height
      };
    } else {
      if (dotF <= -0.92) return { visible: false, x: -999, y: -999 };
      const stereoScale = 1.48 * tanHalfFov;
      const denom = 1.0 + dotF;
      const px = dotR / denom;
      const py = dotU / denom;
      const ndcX = px / (aspect * stereoScale);
      const ndcY = py / stereoScale;
      const visible = Math.abs(ndcX) <= 1.2 && Math.abs(ndcY) <= 1.2;
      return {
        visible,
        x: (ndcX * 0.5 + 0.5) * this.width,
        y: (0.5 - ndcY * 0.5) * this.height
      };
    }
  }

  // Unproject a screen click (CSS px) to exact equirectangular (u, v)
  screenToUv(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
    const aspect = rect.width / Math.max(1, rect.height);
    const tanHalfFov = Math.tan((this.fov * Math.PI) / 360);
    const { forward, right, up } = this.getCameraBasis();

    let rx, ry, rz;
    if (this.planetMix < 0.5) {
      rx = forward[0] + right[0] * (ndcX * aspect * tanHalfFov) + up[0] * (ndcY * tanHalfFov);
      ry = forward[1] + right[1] * (ndcX * aspect * tanHalfFov) + up[1] * (ndcY * tanHalfFov);
      rz = forward[2] + right[2] * (ndcX * aspect * tanHalfFov) + up[2] * (ndcY * tanHalfFov);
    } else {
      const stereoScale = 1.48 * tanHalfFov;
      const px = ndcX * aspect * stereoScale;
      const py = ndcY * stereoScale;
      const r2 = px * px + py * py;
      const denom = 1 + r2;
      const lx = (2 * px) / denom;
      const ly = (2 * py) / denom;
      const lz = (1 - r2) / denom;
      rx = right[0] * lx + up[0] * ly + forward[0] * lz;
      ry = right[1] * lx + up[1] * ly + forward[1] * lz;
      rz = right[2] * lx + up[2] * ly + forward[2] * lz;
    }

    const len = Math.hypot(rx, ry, rz) || 1;
    return PanoramaViewer.dirToUv([rx / len, ry / len, rz / len]);
  }

  flyTo(targetYaw, targetPitch, targetFov = null, duration = 950) {
    // Take shortest angular path for yaw
    const currentYaw = this.yaw;
    let deltaYaw = ((targetYaw - currentYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.flyAnim = {
      startTime: performance.now(),
      duration,
      startYaw: currentYaw,
      endYaw: currentYaw + deltaYaw,
      startPitch: this.pitch,
      endPitch: Math.max(-Math.PI * 0.48, Math.min(Math.PI * 0.48, targetPitch)),
      startFov: this.fov,
      endFov: targetFov !== null ? Math.max(this.minFov, Math.min(this.maxFov, targetFov)) : this.fov
    };
    this.velYaw = 0;
    this.velPitch = 0;
  }

  flyToUv(u, v, fov = null, duration = 950) {
    const { yaw, pitch } = PanoramaViewer.uvToAngles(u, v);
    this.flyTo(yaw, pitch, fov, duration);
  }

  setPlanetMode(enabled) {
    this.planetMode = enabled;
    if (enabled) {
      this.flyTo(this.yaw, -Math.PI * 0.46, 98, 900);
    } else {
      this.flyTo(this.yaw, 0.06, 76, 850);
    }
  }

  triggerScan() {
    this.scanTime = performance.now();
    this.scanOrigin = this.getCameraBasis().forward;
  }

  zoomBy(deltaFov) {
    this.flyAnim = null;
    this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, this.targetFov + deltaFov));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

    const canvas = this.canvas;
    const onPointerDown = (x, y) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastX = x;
      this.lastY = y;
      this.velYaw = 0;
      this.velPitch = 0;
      this.flyAnim = null;
      canvas.classList.add('dragging');
      if (this.onUserInteract) this.onUserInteract();
    };

    const onPointerMove = (x, y) => {
      if (!this.isDragging) return;
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      if (Math.hypot(dx, dy) > 2.5) this.dragMoved = true;
      this.lastX = x;
      this.lastY = y;

      const sensitivity = (this.fov / 75) * 0.0031;
      const dYaw = -dx * sensitivity;
      const dPitch = dy * sensitivity;

      this.yaw += dYaw;
      this.pitch = Math.max(-Math.PI * 0.485, Math.min(Math.PI * 0.485, this.pitch + dPitch));
      this.velYaw = dYaw * 0.85;
      this.velPitch = dPitch * 0.85;
    };

    const onPointerUp = (x, y) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      canvas.classList.remove('dragging');
      if (!this.dragMoved && this.onCanvasClick) {
        this.onCanvasClick(x, y);
      }
    };

    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      onPointerDown(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => onPointerMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', (e) => onPointerUp(e.clientX, e.clientY));

    // Double click smooth zoom-in toward clicked point
    canvas.addEventListener('dblclick', (e) => {
      const { u, v } = this.screenToUv(e.clientX, e.clientY);
      const nextFov = this.fov > 55 ? 46 : 76;
      this.flyToUv(u, v, nextFov, 680);
    });

    // Wheel zoom
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.flyAnim = null;
        this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, this.targetFov + e.deltaY * 0.045));
        if (this.onUserInteract) this.onUserInteract();
      },
      { passive: false }
    );

    // Touch drag + pinch zoom
    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
        } else if (e.touches.length === 2) {
          this.isDragging = false;
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      },
      { passive: true }
    );

    canvas.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length === 1) {
          onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
        } else if (e.touches.length === 2) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const delta = this.pinchDist - dist;
          this.pinchDist = dist;
          this.targetFov = Math.max(this.minFov, Math.min(this.maxFov, this.targetFov + delta * 0.12));
        }
      },
      { passive: true }
    );

    canvas.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) {
        onPointerUp(this.lastX, this.lastY);
      }
    });

    // Keyboard WASD / Arrow navigation
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      this.keysDown.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });
  }

  startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.update(now, dt);
      this.render(now);

      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  update(now, dt) {
    // Smooth fly-to animation
    if (this.flyAnim) {
      const t = Math.min(1, (now - this.flyAnim.startTime) / this.flyAnim.duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.yaw = this.flyAnim.startYaw + (this.flyAnim.endYaw - this.flyAnim.startYaw) * ease;
      this.pitch = this.flyAnim.startPitch + (this.flyAnim.endPitch - this.flyAnim.startPitch) * ease;
      this.fov = this.flyAnim.startFov + (this.flyAnim.endFov - this.flyAnim.startFov) * ease;
      this.targetFov = this.fov;
      if (t >= 1) this.flyAnim = null;
    } else {
      // Keyboard controls
      const moveSpeed = (this.fov / 75) * 1.15 * dt;
      if (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA')) {
        this.yaw -= moveSpeed;
        if (this.onUserInteract) this.onUserInteract();
      }
      if (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD')) {
        this.yaw += moveSpeed;
        if (this.onUserInteract) this.onUserInteract();
      }
      if (this.keysDown.has('ArrowUp') || this.keysDown.has('KeyW')) {
        this.pitch = Math.min(Math.PI * 0.485, this.pitch + moveSpeed * 0.8);
        if (this.onUserInteract) this.onUserInteract();
      }
      if (this.keysDown.has('ArrowDown') || this.keysDown.has('KeyS')) {
        this.pitch = Math.max(-Math.PI * 0.485, this.pitch - moveSpeed * 0.8);
        if (this.onUserInteract) this.onUserInteract();
      }

      // Inertia damping
      if (!this.isDragging) {
        this.yaw += this.velYaw;
        this.pitch = Math.max(-Math.PI * 0.485, Math.min(Math.PI * 0.485, this.pitch + this.velPitch));
        const damp = Math.pow(0.06, dt);
        this.velYaw *= damp;
        this.velPitch *= damp;

        if (this.autoRotate && Math.abs(this.velYaw) < 0.001) {
          this.yaw += 0.075 * dt;
        }
      }

      // Smooth FOV easing
      this.fov += (this.targetFov - this.fov) * Math.min(1, dt * 11);
    }

    // Smooth Little Planet transition
    const targetMix = this.planetMode ? 1 : 0;
    this.planetMix += (targetMix - this.planetMix) * Math.min(1, dt * 5.5);
  }

  render(now) {
    const gl = this.gl;
    const { forward, right, up } = this.getCameraBasis();
    const aspect = this.width / Math.max(1, this.height);
    const tanHalfFov = Math.tan((this.fov * Math.PI) / 360);

    let scanProgress = -1.0;
    if (this.scanTime > 0) {
      const p = (now - this.scanTime) / (this.scanDuration * 1000);
      if (p <= 1.0) {
        scanProgress = p;
      } else {
        this.scanTime = -1;
      }
    }

    gl.uniform1f(this.uniforms.uAspect, aspect);
    gl.uniform1f(this.uniforms.uTanHalfFov, tanHalfFov);
    gl.uniform3fv(this.uniforms.uForward, forward);
    gl.uniform3fv(this.uniforms.uRight, right);
    gl.uniform3fv(this.uniforms.uUp, up);
    gl.uniform1f(this.uniforms.uPlanetMix, this.planetMix);
    gl.uniform1i(this.uniforms.uFilter, this.filterMode);
    gl.uniform1f(this.uniforms.uTime, now * 0.001);
    gl.uniform1f(this.uniforms.uScanProgress, scanProgress);
    gl.uniform3fv(this.uniforms.uScanOrigin, this.scanOrigin);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (this.onRender) {
      this.onRender({ yaw: this.yaw, pitch: this.pitch, fov: this.fov, scanProgress });
    }
  }
}

window.PanoramaViewer = PanoramaViewer;
