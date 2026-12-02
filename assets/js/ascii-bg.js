/**
 * DedSec Crimson & Violet ASCII 3D Engine
 * Portfolio Eliott.net
 */
(function () {
    const canvas = document.createElement('canvas');
    canvas.id = 'ascii-canvas';
    Object.assign(canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '-2',
      pointerEvents: 'none',
      backgroundColor: '#05040a'
    });
    document.body.prepend(canvas);
  
    const ctx = canvas.getContext('2d');
    const CHAR_RAMP = ' .:-=+*#%@';
    const BG_CHARS = '01ABCDEF/\\|:;+=-*#<>[]{}';
    const CELL_W = 10;
    const CELL_H = 16;
  
    let cols = 0;
    let rows = 0;
    let rainDrops = [];
    let mouseX = 0;
    let mouseY = 0;
  
    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      cols = Math.ceil(canvas.width / CELL_W);
      rows = Math.ceil(canvas.height / CELL_H);
      rainDrops = Array.from({ length: cols }, () => Math.random() * rows);
    }
  
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });
    resize();
  
    const points3D = [];
  
    // 1. Anneau orbital principal (Type gyroscope réseau)
    for (let i = 0; i < 160; i++) {
      const theta = (i / 160) * Math.PI * 2;
      for (let r = 1.65; r <= 1.85; r += 0.1) {
        points3D.push({
          x: Math.cos(theta) * r,
          y: Math.sin(theta) * 0.25,
          z: Math.sin(theta) * r,
          type: 'ring1'
        });
      }
    }
  
    // 2. Second anneau incliné
    for (let i = 0; i < 140; i++) {
      const theta = (i / 140) * Math.PI * 2;
      const rawX = Math.cos(theta) * 1.45;
      const rawY = Math.sin(theta) * 1.45;
      points3D.push({
        x: rawX * 0.7,
        y: rawY,
        z: rawX * 0.7,
        type: 'ring2'
      });
    }
  
    // 3. Noyau central (Sphère facettée / bouclier cyber)
    const latSteps = 22;
    const lonSteps = 36;
    for (let i = 0; i <= latSteps; i++) {
      const phi = (i / latSteps) * Math.PI;
      for (let j = 0; j < lonSteps; j++) {
        const theta = (j / lonSteps) * Math.PI * 2;
        const mod = 1 + 0.08 * Math.sin(phi * 6) * Math.cos(theta * 6);
        const r = 0.92 * mod;
        points3D.push({
          x: r * Math.sin(phi) * Math.cos(theta),
          y: r * Math.cos(phi),
          z: r * Math.sin(phi) * Math.sin(theta),
          type: 'core'
        });
      }
    }
  
    let angleX = 0.35;
    let angleY = 0;
    let frame = 0;
  
    function render() {
      frame++;
      ctx.fillStyle = '#05040a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  
      ctx.font = '13px "Fira Code", monospace';
      ctx.textBaseline = 'top';
  
      // Pluie ASCII DedSec en arrière-plan
      for (let i = 0; i < cols; i++) {
        if (i % 2 !== 0) continue;
        const yPos = Math.floor(rainDrops[i]);
        if (yPos >= 0 && yPos < rows) {
          const char = BG_CHARS[(i + frame) % BG_CHARS.length];
          const isCrimson = i % 6 === 0;
          ctx.fillStyle = isCrimson
            ? 'rgba(244, 63, 94, 0.14)'
            : 'rgba(139, 92, 246, 0.14)';
          ctx.fillText(char, i * CELL_W, yPos * CELL_H);
        }
        if (frame % 3 === 0) {
          rainDrops[i] += 0.65;
          if (rainDrops[i] > rows && Math.random() > 0.96) {
            rainDrops[i] = 0;
          }
        }
      }
  
      // Projection 3D du Noyau Cyber
      const zBuffer = new Float32Array(cols * rows).fill(-999);
      const charBuffer = new Array(cols * rows).fill(null);
  
      angleY += 0.012 + mouseX * 0.01;
      const currentAngleX = angleX + mouseY * 0.25;
  
      const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
      const cosX = Math.cos(currentAngleX), sinX = Math.sin(currentAngleX);
  
      const centerX = canvas.width > 992 ? cols * 0.68 : cols * 0.5;
      const centerY = rows * 0.48;
      const scale = Math.min(cols, rows) * (canvas.width > 992 ? 0.36 : 0.32);
  
      for (let i = 0; i < points3D.length; i++) {
        const p = points3D[i];
  
        let x1 = p.x * cosY - p.z * sinY;
        let z1 = p.z * cosY + p.x * sinY;
  
        let y2 = p.y * cosX - z1 * sinX;
        let z2 = z1 * cosX + p.y * sinX;
  
        const fov = 4.2;
        const ooz = 1 / (fov + z2);
        const projX = Math.floor(centerX + x1 * scale * ooz * 1.8);
        const projY = Math.floor(centerY + y2 * scale * ooz);
  
        if (projX >= 0 && projX < cols && projY >= 0 && projY < rows) {
          const idx = projY * cols + projX;
          if (ooz > zBuffer[idx]) {
            zBuffer[idx] = ooz;
  
            const lum = Math.max(0, Math.min(1, (z2 + 1.8) / 3.4));
            const charIdx = Math.floor(lum * (CHAR_RAMP.length - 1));
            const mix = (x1 + 1.8) / 3.6;
  
            charBuffer[idx] = {
              char: CHAR_RAMP[charIdx],
              lum,
              mix,
              type: p.type
            };
          }
        }
      }
  
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = charBuffer[r * cols + c];
          if (!cell) continue;
  
          const red = Math.round(244 * (1 - cell.mix) + 139 * cell.mix);
          const green = Math.round(63 * (1 - cell.mix) + 92 * cell.mix);
          const blue = Math.round(94 * (1 - cell.mix) + 246 * cell.mix);
          const alpha = (0.18 + cell.lum * 0.45).toFixed(2);
  
          ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
          ctx.fillText(cell.char, c * CELL_W, r * CELL_H);
        }
      }
  
      requestAnimationFrame(render);
    }
  
    render();
  })();