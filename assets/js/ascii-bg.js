/**
 * DedSec Watch Dogs 2 — Real-Time 3D WebGL Raymarched ASCII Skull
 * 100% autonome (aucun fichier 3D externe requis) — Portfolio Eliott.net
 */
(function () {
    const CELL_W = 9;
    const CELL_H = 14;
    const CHARS = ' .,:;i1tfLCG08@#';
  
    // Canvas WebGL plein écran en arrière-plan
    const canvas = document.createElement('canvas');
    canvas.id = 'ascii-canvas';
    Object.assign(canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '-2',
      pointerEvents: 'none',
      backgroundColor: '#040308'
    });
    document.body.prepend(canvas);
  
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) {
      console.error('WebGL non supporté sur ce navigateur.');
      return;
    }
  
    // =========================================================================
    // 1. ATLAS DE POLICE MONOSPACE HAUTE DÉFINITION (16 GLYPHES ASCII)
    // =========================================================================
    function createFontAtlas() {
      const glyphSize = 32;
      const atlas = document.createElement('canvas');
      atlas.width = glyphSize * CHARS.length;
      atlas.height = glyphSize;
      const ctx = atlas.getContext('2d');
  
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, atlas.width, atlas.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Fira Code", "Consolas", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
  
      for (let i = 0; i < CHARS.length; i++) {
        ctx.fillText(CHARS[i], i * glyphSize + glyphSize * 0.5, glyphSize * 0.54);
      }
  
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }
  
    // =========================================================================
    // 2. SHADERS WEBGL (PASSE 1: RAYMARCHING 3D SDF | PASSE 2: RENDU ASCII + GLITCH)
    // =========================================================================
    const QUAD_VS = `
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
  
    const RAYMARCH_FS = `
      precision highp float;
  
      uniform vec2 uGridRes;
      uniform vec2 uScreenRes;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uScroll;
      uniform float uScanY;
  
      mat2 rot(float a) {
        float s = sin(a);
        float c = cos(a);
        return mat2(c, -s, s, c);
      }
  
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
  
      float sdSphere(vec3 p, float r) {
        return length(p) - r;
      }
  
      float sdEllipsoid(vec3 p, vec3 r) {
        float k0 = length(p / r);
        float k1 = length(p / (r * r));
        return k0 * (k0 - 1.0) / max(k1, 0.0001);
      }
  
      float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
        vec3 pa = p - a;
        vec3 ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h) - r;
      }
  
      float sdRoundBox(vec3 p, vec3 b, float r) {
        vec3 q = abs(p) - b;
        return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
      }
  
      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }
  
      float smax(float a, float b, float k) {
        return -smin(-a, -b, k);
      }
  
      // Retourne vec2(distance, materialID)
      // 1.0 = os du crâne | 2.0 = yeux cyber DedSec | 3.0 = dents | 4.0 = anneau orbital
      vec2 map(vec3 p) {
        vec3 q = vec3(abs(p.x), p.y, p.z);
  
        // 1. Calotte crânienne principale
        float d = sdEllipsoid(p - vec3(0.0, 0.28, -0.10), vec3(0.66, 0.63, 0.77));
  
        // Creusement subtil des tempes
        float temple = sdEllipsoid(q - vec3(0.69, 0.14, 0.26), vec3(0.19, 0.25, 0.26));
        d = smax(d, -temple, 0.10);
  
        // 2. Arcades sourcilières agressives
        float brow = sdCapsule(q, vec3(0.03, 0.18, 0.57), vec3(0.42, 0.26, 0.47), 0.105);
        d = smin(d, brow, 0.08);
  
        // 3. Pommettes saillantes & arcades zygomatiques
        float cheek = sdCapsule(q, vec3(0.31, -0.15, 0.50), vec3(0.55, -0.12, 0.22), 0.125);
        d = smin(d, cheek, 0.085);
        float arch = sdCapsule(q, vec3(0.54, -0.12, 0.22), vec3(0.52, -0.10, -0.22), 0.072);
        d = smin(d, arch, 0.06);
  
        // Arête nasale entre les yeux
        float noseBridge = sdCapsule(p, vec3(0.0, 0.17, 0.59), vec3(0.0, -0.02, 0.65), 0.072);
        d = smin(d, noseBridge, 0.06);
  
        // 4. Maxillaire supérieur (bloc de la mâchoire haute)
        float maxilla = sdEllipsoid(p - vec3(0.0, -0.34, 0.36), vec3(0.33, 0.24, 0.34));
        d = smin(d, maxilla, 0.08);
  
        // Creusement sous les pommettes et derrière la nuque pour affiner la silhouette
        float underCheek = sdEllipsoid(q - vec3(0.52, -0.45, 0.12), vec3(0.24, 0.26, 0.34));
        d = smax(d, -underCheek, 0.08);
        float napeCut = sdEllipsoid(p - vec3(0.0, -0.68, -0.48), vec3(0.74, 0.55, 0.62));
        d = smax(d, -napeCut, 0.08);
  
        // 5. Orbites oculaires profondes et anguleuses
        vec3 ep = q - vec3(0.26, 0.05, 0.58);
        ep.xy = rot(-0.17) * ep.xy;
        float eyeSocket = sdRoundBox(ep, vec3(0.112, 0.092, 0.25), 0.072);
        d = smax(d, -eyeSocket, 0.042);
  
        // 6. Cavité nasale triangulaire (forme de pique inversé)
        float noseCut = sdCapsule(q, vec3(0.015, -0.07, 0.66), vec3(0.068, -0.27, 0.62), 0.065);
        noseCut = min(noseCut, sdCapsule(p, vec3(0.0, -0.06, 0.64), vec3(0.0, -0.25, 0.45), 0.055));
        d = smax(d, -noseCut, 0.024);
  
        // 7. Mâchoire inférieure (mandibule sculptée + menton)
        float ramus = sdCapsule(q, vec3(0.45, -0.16, 0.02), vec3(0.39, -0.60, 0.09), 0.072);
        float jawBody = sdCapsule(q, vec3(0.39, -0.60, 0.09), vec3(0.15, -0.78, 0.48), 0.082);
        float chin = sdRoundBox(p - vec3(0.0, -0.77, 0.49), vec3(0.145, 0.065, 0.09), 0.058);
        float jaw = smin(ramus, jawBody, 0.08);
        jaw = smin(jaw, chin, 0.08);
  
        // Intérieur creux de la mâchoire
        float mouthHollow = sdEllipsoid(p - vec3(0.0, -0.58, 0.20), vec3(0.27, 0.24, 0.28));
        jaw = smax(jaw, -mouthHollow, 0.04);
        d = smin(d, jaw, 0.04);
  
        // Fente buccale entre maxillaire et mandibule
        float mouthGap = sdRoundBox(p - vec3(0.0, -0.57, 0.46), vec3(0.32, 0.095, 0.26), 0.028);
        d = smax(d, -mouthGap, 0.02);
  
        float mat = 1.0;
  
        // 8. Rangées de dents 3D individuelles (haut + bas)
        float teeth = 1e5;
        // Supérieures
        teeth = min(teeth, sdCapsule(q, vec3(0.044, -0.46, 0.625), vec3(0.044, -0.555, 0.625), 0.031));
        teeth = min(teeth, sdCapsule(q, vec3(0.122, -0.46, 0.595), vec3(0.122, -0.555, 0.595), 0.030));
        teeth = min(teeth, sdCapsule(q, vec3(0.198, -0.46, 0.535), vec3(0.198, -0.555, 0.535), 0.030));
        teeth = min(teeth, sdCapsule(q, vec3(0.265, -0.46, 0.445), vec3(0.265, -0.550, 0.445), 0.029));
        // Inférieures
        teeth = min(teeth, sdCapsule(q, vec3(0.042, -0.595, 0.605), vec3(0.042, -0.680, 0.605), 0.028));
        teeth = min(teeth, sdCapsule(q, vec3(0.118, -0.595, 0.575), vec3(0.118, -0.680, 0.575), 0.028));
        teeth = min(teeth, sdCapsule(q, vec3(0.190, -0.595, 0.515), vec3(0.190, -0.675, 0.515), 0.027));
        teeth = min(teeth, sdCapsule(q, vec3(0.255, -0.595, 0.430), vec3(0.255, -0.670, 0.430), 0.026));
  
        if (teeth < d) {
          d = teeth;
          mat = 3.0;
        }
  
        // 9. Noyaux oculaires cybernétiques rouges enfouis dans les orbites
        float eyeCore = sdSphere(q - vec3(0.26, 0.05, 0.39), 0.068);
        if (eyeCore < d) {
          d = eyeCore;
          mat = 2.0;
        }
  
        // 10. Anneau orbital DedSec incliné qui tourne autour du crâne
        vec3 rp = p;
        rp.yz = rot(0.32) * rp.yz;
        rp.xy = rot(-0.22) * rp.xy;
        rp.xz = rot(uTime * 0.6) * rp.xz;
        float ring = length(vec2(length(rp.xz) - 1.18, rp.y)) - 0.017;
        if (ring < d) {
          d = ring;
          mat = 4.0;
        }
  
        return vec2(d, mat);
      }
  
      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.004, -0.004);
        return normalize(
          e.xyy * map(p + e.xyy).x +
          e.yyx * map(p + e.yyx).x +
          e.yxy * map(p + e.yxy).x +
          e.xxx * map(p + e.xxx).x
        );
      }
  
      float calcAO(vec3 p, vec3 n) {
        float occ = 0.0;
        float sca = 1.0;
        for (int i = 0; i < 4; i++) {
          float h = 0.03 + 0.075 * float(i);
          float d = map(p + h * n).x;
          occ += (h - d) * sca;
          sca *= 0.72;
        }
        return clamp(1.0 - 2.6 * occ, 0.08, 1.0);
      }
  
      void main() {
        vec2 normUV = gl_FragCoord.xy / uGridRes;
        vec2 screenPos = normUV * uScreenRes;
        vec2 uv = (screenPos - 0.5 * uScreenRes) / uScreenRes.y;
  
        // Léger recentrage pour encadrer idéalement le crâne sur l'écran d'accueil
        float aspect = uScreenRes.x / uScreenRes.y;
        if (aspect > 1.25) {
          uv.x -= 0.03;
        }
  
        // Caméra 3D + rotation interactive fluide
        vec3 ro = vec3(0.0, 0.02, 3.05);
        vec3 rd = normalize(vec3(uv, -1.35));
  
        float rotY = sin(uTime * 0.55) * 0.42 + uMouse.x * 0.65 + uScroll * 1.4;
        float rotX = cos(uTime * 0.40) * 0.09 + uMouse.y * 0.35;
  
        mat2 mY = rot(rotY);
        mat2 mX = rot(rotX);
  
        // Applique la rotation inverse aux rayons (équivalent à tourner le crâne)
        vec3 rro = ro;
        vec3 rrd = rd;
        rro.yz = mX * rro.yz;
        rrd.yz = mX * rrd.yz;
        rro.xz = mY * rro.xz;
        rrd.xz = mY * rrd.xz;
  
        // Test rapide de sphère englobante (optimisation GPU)
        float b = dot(rro, rrd);
        float c = dot(rro, rro) - 1.75 * 1.75;
        float disc = b * b - c;
  
        float t = 0.0;
        float matId = 0.0;
        bool hit = false;
  
        if (disc > 0.0) {
          t = max(0.2, -b - sqrt(disc));
          float tMax = -b + sqrt(disc);
          for (int i = 0; i < 64; i++) {
            vec3 pos = rro + rrd * t;
            vec2 res = map(pos);
            if (res.x < 0.004) {
              matId = res.y;
              hit = true;
              break;
            }
            t += res.x * 0.92;
            if (t > tMax) break;
          }
        }
  
        vec3 col = vec3(0.0);
        float lum = 0.0;
  
        if (hit) {
          vec3 pos = rro + rrd * t;
          vec3 n = calcNormal(pos);
          float ao = calcAO(pos, n);
  
          // Lumières DedSec : Rouge Cramoisi à gauche + Violet Électrique à droite + Rim Magenta
          vec3 lCrimson = normalize(vec3(-0.85, 0.35, 0.85));
          vec3 lViolet  = normalize(vec3( 0.85, -0.10, 0.80));
          vec3 lRim     = normalize(vec3( 0.00, 0.85, -0.55));
  
          float diffC = max(dot(n, lCrimson), 0.0);
          float diffV = max(dot(n, lViolet), 0.0);
          float diffR = max(dot(n, lRim), 0.0);
  
          vec3 halfC = normalize(lCrimson - rrd);
          vec3 halfV = normalize(lViolet - rrd);
          float spec = pow(max(dot(n, halfC), 0.0), 22.0) * 0.75 +
                       pow(max(dot(n, halfV), 0.0), 22.0) * 0.75;
  
          float fresnel = pow(1.0 - max(dot(n, -rrd), 0.0), 2.4);
  
          if (matId == 2.0) {
            // Yeux DedSec rouge néon incandescent pulsant
            float pulse = 0.8 + 0.2 * sin(uTime * 6.0);
            col = vec3(1.0, 0.12, 0.28) * 1.45 * pulse;
            lum = 0.98;
          } else if (matId == 4.0) {
            // Anneau orbital cybernétique segmenté
            vec3 rp = pos;
            rp.yz = rot(0.32) * rp.yz;
            rp.xy = rot(-0.22) * rp.xy;
            rp.xz = rot(uTime * 0.6) * rp.xz;
            float ang = atan(rp.z, rp.x);
            float seg = smoothstep(-0.15, 0.25, sin(ang * 10.0 + uTime * 2.5));
            col = mix(vec3(0.60, 0.20, 1.0), vec3(1.0, 0.15, 0.35), 0.5 + 0.5 * sin(ang * 2.0));
            col *= (0.35 + 0.95 * seg);
            lum = 0.25 + 0.65 * seg;
          } else {
            // Os du crâne & dents
            vec3 crimsonCol = vec3(1.00, 0.12, 0.32);
            vec3 violetCol  = vec3(0.62, 0.22, 1.00);
            vec3 rimCol     = vec3(1.00, 0.35, 0.85);
  
            col = vec3(0.06, 0.02, 0.10) * ao;
            col += crimsonCol * diffC * 1.15 * ao;
            col += violetCol  * diffV * 1.10 * ao;
            col += rimCol     * (diffR * 0.45 + fresnel * 0.95) * ao;
            col += vec3(1.0, 0.82, 0.92) * spec * ao;
  
            if (matId == 3.0) {
              // Dents plus contrastées et brillantes
              col = mix(col, vec3(1.0, 0.85, 0.95) * ao, 0.35);
            }
  
            // Onde de scan laser horizontale périodique sur le crâne
            float scan = exp(-pow((pos.y - uScanY) * 16.0, 2.0));
            col += vec3(1.0, 0.25, 0.55) * scan * 0.85;
  
            lum = clamp(dot(col, vec3(0.32, 0.42, 0.26)) * 1.18 + scan * 0.35, 0.08, 1.0);
          }
        } else {
          // Arrière-plan : pluie de code hexadécimal DedSec discrète
          vec2 cell = floor(gl_FragCoord.xy);
          float colSeed = hash(vec2(cell.x, 1.0));
          float speed = 4.0 + colSeed * 9.0;
          float drop = fract(cell.y / uGridRes.y + uTime * speed * 0.04 + colSeed * 10.0);
          float trail = pow(1.0 - drop, 7.5);
          float sparse = step(0.55, hash(vec2(cell.x, 9.3)));
          float rain = trail * sparse;
  
          // Légère aura radiale rouge/violette derrière le crâne
          float glow = exp(-dot(uv, uv) * 2.8) * 0.18;
          vec3 rainCol = mix(vec3(0.95, 0.12, 0.32), vec3(0.58, 0.20, 1.0), step(0.5, colSeed));
          col = rainCol * (rain * 0.55 + glow);
          lum = clamp(rain * 0.42 + glow * 0.22, 0.0, 0.55);
        }
  
        gl_FragColor = vec4(clamp(col, 0.0, 1.3), clamp(lum, 0.0, 1.0));
      }
    `;
  
    const ASCII_FS = `
      precision highp float;
  
      uniform sampler2D uSceneTex;
      uniform sampler2D uFontTex;
      uniform vec2 uScreenRes;
      uniform vec2 uGridRes;
      uniform float uTime;
      uniform float uGlitch;
  
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
  
      void main() {
        vec2 screenUV = gl_FragCoord.xy / uScreenRes;
        vec2 gridPos = screenUV * uGridRes;
        vec2 cellCoord = floor(gridPos);
        vec2 localUV = fract(gridPos);
  
        // Glitch Watch Dogs 2 : décalage de bandes horizontales
        float band = floor(cellCoord.y / 3.0);
        float bandNoise = hash(vec2(band, floor(uTime * 16.0)));
        float sliceShift = 0.0;
        if (uGlitch > 0.01 && bandNoise > 0.62) {
          sliceShift = (bandNoise - 0.8) * 14.0 * uGlitch;
        }
  
        vec2 sampleCell = vec2(cellCoord.x + floor(sliceShift), cellCoord.y);
        vec2 cellUV = (sampleCell + 0.5) / uGridRes;
  
        vec4 scene = texture2D(uSceneTex, clamp(cellUV, 0.0, 1.0));
  
        // Séparation chromatique Rouge/Violet pendant les glitchs
        vec3 finalCol = scene.rgb;
        float lum = scene.a;
        if (uGlitch > 0.01) {
          float chromaOff = (1.5 * uGlitch) / uGridRes.x;
          float rChan = texture2D(uSceneTex, clamp(cellUV - vec2(chromaOff, 0.0), 0.0, 1.0)).r;
          float bChan = texture2D(uSceneTex, clamp(cellUV + vec2(chromaOff, 0.0), 0.0, 1.0)).b;
          finalCol.r = max(finalCol.r, rChan * 1.15);
          finalCol.b = max(finalCol.b, bChan * 1.15);
          lum = max(lum, (rChan + bChan) * 0.45);
        }
  
        // Micro-scintillement de caractères ASCII sur les bords lumineux
        float flicker = hash(cellCoord + floor(uTime * 10.0));
        float charLum = lum;
        if (uGlitch > 0.05 && flicker > 0.7) {
          charLum = fract(charLum + flicker * 0.5);
        }
  
        float charIndex = floor(clamp(charLum, 0.0, 0.999) * 16.0);
        vec2 fontUV = vec2((charIndex + localUV.x) / 16.0, 1.0 - localUV.y);
        float glyph = texture2D(uFontTex, fontUV).r;
  
        // Fond obsidienne + glyphe ASCII néon + léger halo CRT
        vec3 bg = vec3(0.016, 0.012, 0.031);
        float scanline = 0.92 + 0.08 * sin(gl_FragCoord.y * 1.8);
        vec3 color = mix(bg, finalCol * 1.25, glyph) + finalCol * 0.10;
        color *= scanline;
  
        gl_FragColor = vec4(color, 1.0);
      }
    `;
  
    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('Erreur shader WebGL:', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
  
    function createProgram(vsSrc, fsSrc) {
      const prog = gl.createProgram();
      const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Erreur link WebGL:', gl.getProgramInfoLog(prog));
        return null;
      }
      return prog;
    }
  
    const rayProg = createProgram(QUAD_VS, RAYMARCH_FS);
    const asciiProg = createProgram(QUAD_VS, ASCII_FS);
    if (!rayProg || !asciiProg) return;
  
    // Quad plein écran partagé
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
  
    const fontTex = createFontAtlas();
  
    // Framebuffer basse résolution (1 pixel = 1 caractère ASCII)
    const fbo = gl.createFramebuffer();
    const fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  
    // Uniform locations
    const rayLoc = {
      aPos: gl.getAttribLocation(rayProg, 'aPos'),
      uGridRes: gl.getUniformLocation(rayProg, 'uGridRes'),
      uScreenRes: gl.getUniformLocation(rayProg, 'uScreenRes'),
      uTime: gl.getUniformLocation(rayProg, 'uTime'),
      uMouse: gl.getUniformLocation(rayProg, 'uMouse'),
      uScroll: gl.getUniformLocation(rayProg, 'uScroll'),
      uScanY: gl.getUniformLocation(rayProg, 'uScanY')
    };
  
    const asciiLoc = {
      aPos: gl.getAttribLocation(asciiProg, 'aPos'),
      uSceneTex: gl.getUniformLocation(asciiProg, 'uSceneTex'),
      uFontTex: gl.getUniformLocation(asciiProg, 'uFontTex'),
      uScreenRes: gl.getUniformLocation(asciiProg, 'uScreenRes'),
      uGridRes: gl.getUniformLocation(asciiProg, 'uGridRes'),
      uTime: gl.getUniformLocation(asciiProg, 'uTime'),
      uGlitch: gl.getUniformLocation(asciiProg, 'uGlitch')
    };
  
    let screenW = 0;
    let screenH = 0;
    let gridW = 0;
    let gridH = 0;
  
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      screenW = Math.floor(window.innerWidth * dpr);
      screenH = Math.floor(window.innerHeight * dpr);
      canvas.width = screenW;
      canvas.height = screenH;
  
      gridW = Math.max(40, Math.floor(window.innerWidth / CELL_W));
      gridH = Math.max(24, Math.floor(window.innerHeight / CELL_H));
  
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridW, gridH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  
    window.addEventListener('resize', resize);
    resize();
  
    // Interactions : souris, scroll et clic glitch DedSec
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let scrollProgress = 0;
    let glitchIntensity = 0;
  
    window.addEventListener('mousemove', (e) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
    });
  
    window.addEventListener('scroll', () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = window.scrollY / maxScroll;
    }, { passive: true });
  
    window.addEventListener('click', () => {
      glitchIntensity = 1.0;
    });
  
    // =========================================================================
    // 3. BOUCLE DE RENDU 60 FPS
    // =========================================================================
    const startTime = performance.now();
  
    function render(now) {
      const t = (now - startTime) * 0.001;
  
      mouseX += (targetMouseX - mouseX) * 0.07;
      mouseY += (targetMouseY - mouseY) * 0.07;
  
      // Glitchs automatiques périodiques façon Watch Dogs 2
      if (glitchIntensity > 0.01) {
        glitchIntensity *= 0.86;
      } else if (Math.random() < 0.008) {
        glitchIntensity = 0.65 + Math.random() * 0.35;
      }
  
      // Onde laser qui balaye le crâne toutes les 5 secondes
      const scanCycle = t % 5.0;
      const scanY = scanCycle < 1.6 ? (1.2 - scanCycle * 1.5) : -3.0;
  
      // --- PASSE 1 : Raymarching 3D SDF dans le Framebuffer ---
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, gridW, gridH);
      gl.useProgram(rayProg);
  
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(rayLoc.aPos);
      gl.vertexAttribPointer(rayLoc.aPos, 2, gl.FLOAT, false, 0, 0);
  
      gl.uniform2f(rayLoc.uGridRes, gridW, gridH);
      gl.uniform2f(rayLoc.uScreenRes, screenW, screenH);
      gl.uniform1f(rayLoc.uTime, t);
      gl.uniform2f(rayLoc.uMouse, mouseX, mouseY);
      gl.uniform1f(rayLoc.uScroll, scrollProgress);
      gl.uniform1f(rayLoc.uScanY, scanY);
  
      gl.drawArrays(gl.TRIANGLES, 0, 6);
  
      // --- PASSE 2 : Conversion ASCII HD + Glitchs sur l'écran ---
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, screenW, screenH);
      gl.useProgram(asciiProg);
  
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(asciiLoc.aPos);
      gl.vertexAttribPointer(asciiLoc.aPos, 2, gl.FLOAT, false, 0, 0);
  
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.uniform1i(asciiLoc.uSceneTex, 0);
  
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fontTex);
      gl.uniform1i(asciiLoc.uFontTex, 1);
  
      gl.uniform2f(asciiLoc.uScreenRes, screenW, screenH);
      gl.uniform2f(asciiLoc.uGridRes, gridW, gridH);
      gl.uniform1f(asciiLoc.uTime, t);
      gl.uniform1f(asciiLoc.uGlitch, glitchIntensity);
  
      gl.drawArrays(gl.TRIANGLES, 0, 6);
  
      requestAnimationFrame(render);
    }
  
    requestAnimationFrame(render);
  })();