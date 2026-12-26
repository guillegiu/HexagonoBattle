// Dados que en vez de puntos llevan un número, escrito de distintas maneras. Ruedan como el clásico. cara(x, n) pinta una cara de 256.
const L = 256, C = L / 2, TAU = Math.PI * 2;
const fondo = (x, a, b) => { const g = x.createRadialGradient(C, C, 25, C, C, L * 0.72); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, L, L); };
const marco = (x, color, w = 3, r = 24, m = 27) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); x.roundRect(m, m, L - 2 * m, L - 2 * m, r); x.stroke(); };
// Texto grabado: una luz abajo y el color encima. Se achica si no entra.
function texto(x, s, tam, fuente, color, luz) {
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `bold ${tam}px ${fuente}`;
  const w = x.measureText(s), k = Math.min(1, 158 / w.width), y = (w.actualBoundingBoxAscent - w.actualBoundingBoxDescent) / 2;
  x.save(); x.translate(C, C); x.scale(k, 1); x.fillStyle = luz; x.fillText(s, 0, y + 3); x.fillStyle = color; x.fillText(s, 0, y); x.restore();
}
const trazo = (x, d, color, w, luz) => { const p = new Path2D(d); x.lineCap = x.lineJoin = 'round'; if (luz) { x.save(); x.translate(0, 3); x.strokeStyle = luz; x.lineWidth = w; x.stroke(p); x.restore(); } x.strokeStyle = color; x.lineWidth = w; x.stroke(p); };
const ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'], SERIF = 'Georgia, "Times New Roman", serif', PALO = '"Trebuchet MS", Verdana, sans-serif';
// El 6 lleva su raya, para no confundirlo dado vuelta.
const raya = (x, n, color, y = 214) => { if (n === 6) { x.fillStyle = color; x.fillRect(C - 32, y, 64, 8); } };
const romano = (a, b, tinta, luz, filo) => (x, n) => { fondo(x, a, b); marco(x, filo); texto(x, ROMANO[n], 138, SERIF, tinta, luz); x.fillStyle = tinta; x.fillRect(C - 74, 58, 148, 7); x.fillRect(C - 74, 191, 148, 7); };
const TIZA = ['', 'M112 88l22-20v120', 'M92 92c6-32 70-32 70 6 0 30-46 54-72 88h78', 'M94 80c20-24 66-16 64 14-1 22-22 30-40 30 24 0 46 10 44 34-2 34-56 38-74 10', 'M146 188V68L88 150h82', 'M158 70h-56l-6 50c26-14 68-8 66 30-2 42-56 46-72 18', 'M150 70c-40 14-60 56-56 88 4 36 66 38 68-2 1-36-50-40-66-6'];
const CHINO = ['', 'M66 128h124', 'M86 88h84M62 172h132', 'M80 76h96M90 126h76M62 180h132', 'M68 76h120v104H68zM110 78c0 34-6 50-26 64M144 78v44q0 12 14 12h20', 'M76 74h104M122 76l-16 104M88 122h70l-6 58M60 182h136', 'M124 58l10 20M62 100h132M106 128c-6 24-20 42-38 58M150 128c10 22 24 40 40 56'];

export const NUMEROS = [
  { id: 'romano', nombre: 'Romanos en piedra', nota: 'Del I al VI, tallados en piedra clara.', roughness: 0.6, cara: romano('#efe9dc', '#cfc5b0', '#6a2028', '#fffdf6', '#a8977a') },
  { id: 'romanooro', nombre: 'Romanos en oro', nota: 'Del I al VI, en letras doradas sobre negro.', roughness: 0.25, cara: romano('#2e2b30', '#141216', '#eabf55', '#5a3e10', '#b08a34') },
  { id: 'romanoazul', nombre: 'Romanos en azul', nota: 'Del I al VI, en marfil sobre azul profundo.', roughness: 0.3, cara: romano('#2c4f8e', '#16305f', '#f6ecd4', '#0a1a38', '#c9b27a') },
  { id: 'numero', nombre: 'Números', nota: 'Del 1 al 6, grandes y claros.', roughness: 0.35, cara: (x, n) => { fondo(x, '#fffaf0', '#eadfc4'); texto(x, String(n), 176, PALO, n === 1 ? '#c9281f' : '#2c241a', '#ffffff'); raya(x, n, '#2c241a', 208); } },
  { id: 'numerorojo', nombre: 'Números en rojo', nota: 'Del 1 al 6, en blanco sobre rojo.', roughness: 0.35, cara: (x, n) => { fondo(x, '#d8392e', '#a01c16'); texto(x, String(n), 176, PALO, '#fff6e6', '#6a0e0a'); raya(x, n, '#fff6e6', 208); } },
  { id: 'pizarra', nombre: 'Pizarra', nota: 'Números hechos a mano con tiza.', roughness: 0.95, cara: (x, n) => {
    fondo(x, '#35503f', '#22362a'); x.strokeStyle = 'rgba(255,255,255,0.05)'; x.lineWidth = 16; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-10, 30 + i * 50); x.lineTo(266, 5 + i * 50); x.stroke(); }
    trazo(x, TIZA[n], 'rgba(255,255,255,0.92)', 13); for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(45,68,54,0.75)'; x.fillRect(60 + (i * 61) % 136, 60 + (i * 97) % 140, 1 + i % 3, 2); } raya(x, n, 'rgba(255,255,255,0.85)', 206); marco(x, '#8a5a30', 9, 20, 20); } },
  { id: 'palitos', nombre: 'Palitos', nota: 'Rayas talladas en madera, como quien lleva la cuenta: la quinta cruza a las otras.', roughness: 0.8, cara: (x, n) => {
    fondo(x, '#c08a50', '#94602e'); x.strokeStyle = 'rgba(80,44,14,0.25)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 14 + i * 29); x.bezierCurveTo(80, 4 + i * 29, 170, 26 + i * 29, 256, 12 + i * 29); x.stroke(); }
    const v = Math.min(n, 4), x0 = n === 6 ? 72 : C - (v - 1) * 14; let d = ''; for (let i = 0; i < v; i++) d += `M${x0 + i * 28} 74V182`; if (n >= 5) d += `M${x0 - 20} 164L${x0 + 104} 92`; if (n === 6) d += 'M196 74V182'; trazo(x, d, '#3a1c08', 12, 'rgba(255,220,160,0.5)'); } },
  { id: 'pincel', nombre: 'Pincel', nota: 'Los números en caracteres chinos, a tinta sobre papel.', roughness: 0.85, cara: (x, n) => { fondo(x, '#f8f0dc', '#e2d2ae'); trazo(x, CHINO[n], n === 1 ? '#b3261e' : '#1d1814', 15); marco(x, '#b3261e', 3); } },
  { id: 'barras', nombre: 'Puntos y barras', nota: 'A la manera maya: cada punto vale uno y la barra, cinco.', roughness: 0.6, cara: (x, n) => {
    fondo(x, '#3e8f86', '#22605a'); marco(x, '#e8c872', 5, 14); const t = n % 5, y = n === 6 ? 96 : C; x.fillStyle = '#f6e6b8'; for (let i = 0; i < t; i++) { x.beginPath(); x.arc(C + (i - (t - 1) / 2) * 42, y, 17, 0, TAU); x.fill(); } if (n >= 5) { x.beginPath(); x.roundRect(54, n === 6 ? 134 : 112, 148, 32, 10); x.fill(); } } },
  { id: 'figuras', nombre: 'Figuras', nota: 'Cada cara, una figura con tantas puntas como el número. El 1 es una forma redonda con una sola punta, que entra desde arriba; el 2, una lente, y del 3 en adelante, estrellas de lados curvos.', roughness: 0.35, cara: (x, n) => {
    fondo(x, '#4a3f7a', '#2c2450'); const col = ['', '#ff6a5a', '#ffb14a', '#ffe05a', '#7be07a', '#5ac8fa', '#e08aff'][n]; let d;
    if (n === 1) d = 'M128 134C134 100 150 62 180 62C212 62 220 100 214 130C206 170 166 198 128 198C90 198 50 170 42 130C36 100 44 62 76 62C106 62 122 100 128 134z'; else if (n === 2) d = 'M52 128Q128 44 204 128Q128 212 52 128z'; else {
      // Del 3 al 6: n puntas unidas por curvas que entran hacia el centro.
      const R = 92, m = [0, 0, 0, 4, 6, 22, 34][n], cy = n === 3 ? 144 : n === 5 ? 134 : C, p = (i, r) => { const a = i * TAU / n + (n === 4 ? TAU / 8 : 0); return `${(C + Math.sin(a) * r).toFixed(1)} ${(cy - Math.cos(a) * r).toFixed(1)}`; };
      d = `M${p(0, R)}`; for (let i = 0; i < n; i++) d += `Q${p(i + 0.5, m)} ${p(i + 1, R)}`; d += 'z';
    }
    x.globalAlpha = 0.28; x.fillStyle = col; x.fill(new Path2D(d)); x.globalAlpha = 1; trazo(x, d, col, 10); } },
];
