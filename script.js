/**
 * Mini-app Canvas: sistema de partículas interactivas
 * Requisitos cubiertos:
 * - Canvas responsive (resize) con ajuste de resolución real (DPR).
 * - Mínimo 50 elementos (se crean 80 por defecto).
 * - Clase Particle con propiedades: x, y, velocidadX, velocidadY, color, tamaño.
 * - Animación con requestAnimationFrame (sin setInterval).
 * - Interacción elegida:
 *   1) Repulsión por proximidad del mouse.
 *   2) "Colisión" con el cursor: cambia tamaño y brillo si el cursor toca la partícula.
 */

/** @type {HTMLCanvasElement} */
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Estado del mouse (en coordenadas del canvas)
const mouse = {
  x: 0,
  y: 0,
  active: false, // true cuando el mouse está dentro del canvas
};

// Parámetros del sistema
const SETTINGS = {
  particleCount: 80, // >= 50
  minRadius: 3,
  maxRadius: 10,
  speedMin: -1.4,
  speedMax: 1.4,
  // Radio de influencia del mouse para repulsión
  influenceRadius: 120,
  // Intensidad de la repulsión (vector inverso a la distancia)
  repelStrength: 2.0,
  // "Fricción" para no tener movimiento infinito (0.98 = desacelera suavemente)
  damping: 0.985,
};

// Utilidades matemáticas
function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Ajusta el tamaño real del canvas usando:
 * - tamaño CSS (width/height) => tamaño visible
 * - devicePixelRatio => resolución nítida (evita blur)
 */
function resizeCanvasToDisplaySize() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  // Tamaño real en pixeles (coordenadas internas del canvas)
  const displayWidth = Math.round(rect.width * dpr);
  const displayHeight = Math.round(rect.height * dpr);

  // Solo reajustar si cambió
  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;

    // Escalamos el contexto para que 1 unidad = 1 px CSS (matemática simple)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
}

// Clase principal: partícula
class Particle {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} vx
   * @param {number} vy
   * @param {string} color
   * @param {number} r
   */
  constructor(x, y, vx, vy, color, r) {
    this.x = x;
    this.y = y;

    // Requisito: velocidadX / velocidadY
    this.velocidadX = vx;
    this.velocidadY = vy;

    // Requisito: color y tamaño
    this.color = color;
    this.tamano = r;

    // Estado visual para interacción (transiciones suaves)
    this.hit = 0; // 0..1 (1 = cursor tocando)
  }

  /**
   * Actualiza física y aplica interacción.
   * @param {number} width  ancho en px CSS
   * @param {number} height alto en px CSS
   */
  update(width, height) {
    // 1) Interacción: repulsión con el mouse si está activo.
    if (mouse.active) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;

      // Distancia euclideana: sqrt(dx^2 + dy^2)
      const dist = Math.hypot(dx, dy);

      // "Colisión" con cursor: si dist < radio => hit=1
      // Nota matemática: dist < r implica que el punto (mouse) está dentro del círculo.
      const isTouching = dist < this.tamano;
      this.hit = isTouching ? 1 : this.hit * 0.9; // decae suavemente

      // Repulsión: si está dentro del radio de influencia
      if (dist > 0.0001 && dist < SETTINGS.influenceRadius) {
        // Vector unitario (dx/dist, dy/dist)
        const ux = dx / dist;
        const uy = dy / dist;

        // Fuerza inversamente proporcional a la distancia:
        // mientras más cerca, más empuja.
        const strength =
          SETTINGS.repelStrength * (1 - dist / SETTINGS.influenceRadius);

        // Aplicamos aceleración sobre velocidad (física simple):
        // v = v + u * strength
        this.velocidadX += ux * strength;
        this.velocidadY += uy * strength;
      }
    } else {
      // Si mouse no está activo, decae el hit
      this.hit *= 0.9;
    }

    // 2) Integración del movimiento:
    // x = x + vx; y = y + vy
    this.x += this.velocidadX;
    this.y += this.velocidadY;

    // 3) Damping: reduce velocidad gradualmente
    this.velocidadX *= SETTINGS.damping;
    this.velocidadY *= SETTINGS.damping;

    // 4) Rebote en bordes:
    // Si toca borde, invertimos componente de velocidad.
    if (this.x - this.tamano <= 0) {
      this.x = this.tamano;
      this.velocidadX *= -1;
    }
    if (this.x + this.tamano >= width) {
      this.x = width - this.tamano;
      this.velocidadX *= -1;
    }
    if (this.y - this.tamano <= 0) {
      this.y = this.tamano;
      this.velocidadY *= -1;
    }
    if (this.y + this.tamano >= height) {
      this.y = height - this.tamano;
      this.velocidadY *= -1;
    }
  }

  draw() {
    // Efecto de "colisión": aumenta tamaño y brillo cuando hit está cerca de 1
    const r = this.tamano * (1 + 0.6 * this.hit);

    // Simulamos "brillo" cambiando alpha (opacidad) con hit
    const alpha = 0.65 + 0.35 * this.hit;

    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);

    // Para no depender de librerías: usamos un color base y alpha
    ctx.fillStyle = applyAlphaToHex(this.color, alpha);
    ctx.fill();

    // Contorno sutil
    ctx.lineWidth = 1;
    ctx.strokeStyle = applyAlphaToHex("#ffffff", 0.12 + 0.25 * this.hit);
    ctx.stroke();
  }
}

/**
 * Convierte un hex (#RRGGBB) a rgba con alpha.
 * Si entra un hex inválido, cae a rgba blanco.
 */
function applyAlphaToHex(hex, alpha) {
  const safeAlpha = clamp(alpha, 0, 1);

  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return `rgba(255,255,255,${safeAlpha})`;

  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r},${g},${b},${safeAlpha})`;
}

// Paleta simple (puedes ampliarla)
const COLORS = ["#6ee7ff", "#a78bfa", "#34d399", "#fbbf24", "#fb7185"];

const particles = [];

/**
 * Crea N partículas en posiciones aleatorias.
 * Importante: usamos dimensiones en px CSS.
 */
function initParticles() {
  particles.length = 0;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  for (let i = 0; i < SETTINGS.particleCount; i++) {
    const r = rand(SETTINGS.minRadius, SETTINGS.maxRadius);
    const x = rand(r, width - r);
    const y = rand(r, height - r);

    const vx = rand(SETTINGS.speedMin, SETTINGS.speedMax);
    const vy = rand(SETTINGS.speedMin, SETTINGS.speedMax);

    const color = COLORS[Math.floor(rand(0, COLORS.length))];

    particles.push(new Particle(x, y, vx, vy, color, r));
  }
}

/**
 * Limpia el canvas y dibuja el frame.
 * Nota: usamos clientWidth/clientHeight (px CSS) porque escalamos el contexto con DPR.
 */
function animate() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  // Fondo "limpio" por frame
  ctx.clearRect(0, 0, width, height);

  // Dibujamos un fondo ligero para ayudar a ver movimiento
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(0, 0, width, height);

  // Actualizar y dibujar
  for (const p of particles) {
    p.update(width, height);
    p.draw();
  }

  requestAnimationFrame(animate);
}

/**
 * Mouse move: capturamos coordenadas relativas al canvas.
 * Matemática: (clientX - rect.left, clientY - rect.top)
 */
canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
  mouse.active = true;
});

canvas.addEventListener("mouseenter", () => {
  mouse.active = true;
});

canvas.addEventListener("mouseleave", () => {
  mouse.active = false;
});

/**
 * Resize: ajusta canvas real + reubica partículas dentro de límites.
 * Nota: no recreamos todo por obligación, pero sí corregimos posiciones fuera de rango.
 */
window.addEventListener("resize", () => {
  resizeCanvasToDisplaySize();

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  for (const p of particles) {
    p.x = clamp(p.x, p.tamano, width - p.tamano);
    p.y = clamp(p.y, p.tamano, height - p.tamano);
  }
});

// Bootstrap
resizeCanvasToDisplaySize();
initParticles();
requestAnimationFrame(animate);
