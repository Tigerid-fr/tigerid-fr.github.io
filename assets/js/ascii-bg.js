/**
 * DedSec Watch Dogs 2 — Giant 3D ASCII Cyber Skull Engine
 * Portfolio Eliott.net (Crimson & Electric Violet)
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
      backgroundColor: '#040308'
    });
    document.body.prepend(canvas);
  
    const ctx = canvas.getContext('2d');
    // Palette ASCII très dense pour un rendu net et contrasté
    const CHAR_RAMP = ' .,:;i1tfLCG08@#';
    const BG_STREAM = '01DEDSEC//ROOT#X<>[]{}*+=-';
    const CELL_W = 9;
    const CELL_H = 14;
  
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
  
    // =========================================================================
    // MODÉLISATION 3D PROCÉDURALE DU CRÂNE CYBER DEDSEC + ANNEAU DATA
    // =========================================================================
    const points3D = [];
  
    // 1. Calotte crânienne & visage sculpté (coordonnées sphériques déformées)
    const latSteps = 68;
    const lonSteps = 96;
  
    for (let i = 0; i <= latSteps; i++) {
      const v = i / latSteps; // 0 (haut du crâne) -> 1 (bas)
      const phi = v * Math.PI;
  
      for (let j = 0; j < lonSteps; j++) {
        const u = j / lonSteps;
        const theta = u * Math.PI * 2; // 0 = face avant (+Z)
  
        // Coordonnées de base
        let nx = Math.sin(phi) * Math.sin(theta);
        let ny = -Math.cos(phi); // -1 en haut, +1 en bas
        let nz = Math.sin(phi) * Math.cos(theta);
  
        // Allongement naturel du crâne (arrière plus long, tempes légèrement resserrées)
        let rx = 0.88;
        let ry = 1.05;
        let rz = nz < 0 ? 1.08 : 0.92;
  
        // Resserrement des tempes (zone moyenne-haute)
        if (ny > -0.35 && ny < 0.15) {
          rx -= 0.08 * Math.cos((ny + 0.1) * 6);
        }
  
        // Pommettes saillantes (arcades zygomatiques)
        if (ny > 0.05 && ny < 0.35 && nz > 0.15) {
          const cheek = Math.exp(-Math.pow((ny - 0.18) / 0.11, 2)) * Math.exp(-Math.pow((Math.abs(nx) - 0.55) / 0.22, 2));
          rx += 0.16 * cheek;
          rz += 0.14 * cheek;
        }
  
        // Rétrécissement de la mâchoire inférieure (bloc maxillaire/mandibule)
        if (ny > 0.25) {
          const jawTaper = (ny - 0.25) / 0.75;
          rx *= 1 - 0.38 * jawTaper;
          if (nz < 0) {
            // Coupe nette de l'arrière de la nuque pour dégager la mâchoire
            if (ny > 0.42) continue;
          } else {
            rz *= 1 - 0.18 * jawTaper;
          }
        }
  
        let x = nx * rx;
        let y = ny * ry;
        let z = nz * rz;
  
        // --- SCULPTURE FACIALE (Face avant uniquement : z > 0.2) ---
        if (z > 0.2) {
          // Arcade sourcilière prononcée (regard menaçant / hacker)
          const browDist = Math.abs(y - (-0.06 + Math.abs(x) * 0.12));
          if (browDist < 0.09 && Math.abs(x) < 0.62) {
            z += 0.14 * (1 - browDist / 0.09);
          }
  
          // Orbites oculaires creuses (2 cavités)
          const eyeX = Math.abs(x) - 0.31;
          const eyeY = y - 0.09;
          const eyeDist = Math.sqrt((eyeX * eyeX) / 0.036 + (eyeY * eyeY) / 0.028);
          if (eyeDist < 1.0) {
            // Creuse profondément l'orbite
            z -= 0.36 * (1 - eyeDist * eyeDist);
            // Ajoute un noyau lumineux DedSec au centre de l'œil
            if (eyeDist < 0.28) {
              points3D.push({
                x: x,
                y: y,
                z: z + 0.12,
                part: 'eye'
              });
            }
            continue;
          }
  
          // Cavité nasale triangulaire (forme de pique / triangle inversé)
          if (y > 0.16 && y < 0.42) {
            const noseHalfWidth = ((y - 0.16) / 0.26) * 0.15;
            if (Math.abs(x) < noseHalfWidth) {
              continue; // Trou nasal net
            }
          }
  
          // Fente de la bouche & dents cybernétiques
          if (y > 0.54 && y < 0.72 && Math.abs(x) < 0.36) {
            // Grille de dents verticales
            const toothWave = Math.cos(x * 48);
            if (Math.abs(y - 0.63) < 0.025 || toothWave < -0.35) {
              continue; // Espaces entre les dents
            }
            z += 0.05;
          }
        }
  
        // Ajoute le point de surface avec sa normale approximative pour l'éclairage
        points3D.push({
          x,
          y,
          z,
          part: 'skull'
        });
      }
    }
  
    // 2. Anneau de données DedSec incliné autour du crâne
    for (let i = 0; i < 180; i++) {
      const theta = (i / 180) * Math.PI * 2;
      const r = 1.48;
      const rx = Math.cos(theta) * r;
      const rz = Math.sin(theta) * r;
      points3D.push({
        x: rx,
        y: Math.sin(theta * 2) * 0.12 + 0.15,
        z: rz,
        part: 'ring'
      });
    }
  
    let angleY = -0.25;
    let frame = 0;
    let glitchTimer = 0;
    let glitchOffset = 0;
    let glitchBandY = 0;
  
    function render() {
      frame++;
      ctx.fillStyle = '#040308';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
  
      ctx.font = 'bold 12px "Fira Code", monospace';
      ctx.textBaseline = 'top';
  
      // Déclenchement aléatoire d'un micro-glitch Watch Dogs 2
      if (glitchTimer <= 0 && Math.random() < 0.035) {
        glitchTimer = Math.floor(Math.random() * 6) + 3;
        glitchOffset = (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 6) + 3);
        glitchBandY = Math.floor(Math.random() * rows);
      }
      if (glitchTimer > 0) glitchTimer--;
  
      // --- COUCHE 1 : Flux ASCII arrière-plan (pluie de code DedSec) ---
      for (let i = 0; i < cols; i++) {
        if (i % 2 !== 0) continue;
        const yPos = Math.floor(rainDrops[i]);
        if (yPos >= 0 && yPos < rows) {
          const char = BG_STREAM[(i * 3 + frame) % BG_STREAM.length];
          const isCrimson = i % 4 === 0;
          ctx.fillStyle = isCrimson
            ? 'rgba(244, 63, 94, 0.22)'
            : 'rgba(147, 51, 234, 0.22)';
          ctx.fillText(char, i * CELL_W, yPos * CELL_H);
        }
        if (frame % 2 === 0) {
          rainDrops[i] += 0.75;
          if (rainDrops[i] > rows && Math.random() > 0.95) {
            rainDrops[i] = 0;
          }
        }
      }
  
      // --- COUCHE 2 : Projection 3D du Crâne DedSec XXL ---
      const zBuffer = new Float32Array(cols * rows).fill(-999);
      const charBuffer = new Array(cols * rows).fill(null);
  
      // Rotation douce + suivi interactif de la souris
      const targetAngleY = Math.sin(frame * 0.015) * 0.48 + mouseX * 0.55;
      const targetAngleX = 0.08 + mouseY * 0.35;
      angleY += (targetAngleY - angleY) * 0.08;
  
      const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
      const cosX = Math.cos(targetAngleX), sinX = Math.sin(targetAngleX);
  
      // Placement monumental : bien visible à droite sur PC, centré en grand sur mobile
      const isDesktop = canvas.width > 992;
      const centerX = isDesktop ? cols * 0.66 : cols * 0.5;
      const centerY = isDesktop ? rows * 0.50 : rows * 0.44;
      // Échelle XXL pour que le crâne occupe toute la hauteur de l'écran
      const scale = Math.min(cols * 0.55, rows * 0.95) * (isDesktop ? 1.45 : 1.25);
  
      for (let i = 0; i < points3D.length; i++) {
        const p = points3D[i];
  
        // Rotation Y
        let x1 = p.x * cosY - p.z * sinY;
        let z1 = p.z * cosY + p.x * sinY;
  
        // Rotation X
        let y2 = p.y * cosX - z1 * sinX;
        let z2 = z1 * cosX + p.y * sinX;
  
        const fov = 3.1;
        const ooz = 1 / (fov - z2);
        let projX = Math.floor(centerX + x1 * scale * ooz * 1.65);
        const projY = Math.floor(centerY + y2 * scale * ooz);
  
        // Applique l'effet glitch horizontal sur une bande de l'écran
        if (glitchTimer > 0 && Math.abs(projY - glitchBandY) < 5) {
          projX += glitchOffset;
        }
  
        if (projX >= 0 && projX < cols && projY >= 0 && projY < rows) {
          const idx = projY * cols + projX;
          if (ooz > zBuffer[idx]) {
            zBuffer[idx] = ooz;
  
            // Éclairage directionnel puissant pour faire ressortir les reliefs du crâne
            const light = Math.max(0.15, Math.min(1, (z2 + 1.1) / 2.0));
            const charIdx = Math.floor(light * (CHAR_RAMP.length - 1));
            const mix = Math.max(0, Math.min(1, (x1 + 1.1) / 2.2));
  
            charBuffer[idx] = {
              char: p.part === 'eye' ? '@' : (p.part === 'ring' ? '01#X'[i % 4] : CHAR_RAMP[charIdx]),
              light,
              mix,
              part: p.part
            };
          }
        }
      }
  
      // Rendu final haute intensité Rouge Cramoisi <-> Violet Électrique
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = charBuffer[r * cols + c];
          if (!cell) continue;
  
          if (cell.part === 'eye') {
            // Yeux DedSec rouge néon incandescent pulsant
            const pulse = 0.75 + 0.25 * Math.sin(frame * 0.15);
            ctx.fillStyle = `rgba(255, 30, 66, ${pulse.toFixed(2)})`;
          } else if (cell.part === 'ring') {
            ctx.fillStyle = `rgba(168, 85, 247, 0.72)`;
          } else {
            // Dégradé vif Rouge Cramoisi (255, 35, 75) -> Violet Électrique (155, 65, 255)
            const red = Math.round(255 * (1 - cell.mix) + 155 * cell.mix);
            const green = Math.round(35 * (1 - cell.mix) + 65 * cell.mix);
            const blue = Math.round(75 * (1 - cell.mix) + 255 * cell.mix);
            const alpha = Math.min(1, 0.38 + cell.light * 0.62).toFixed(2);
            ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
          }
  
          ctx.fillText(cell.char, c * CELL_W, r * CELL_H);
        }
      }
  
      requestAnimationFrame(render);
    }
  
    render();
  })();