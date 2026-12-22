// Lee los modelos esculpidos (herramientas/esculpir) y les da materiales con relieve propio, calculado por píxel.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export async function cargarModelo(url) {
  const [r] = await Promise.all([fetch(url), MeshoptDecoder.ready]);
  if (!r.ok) throw new Error(`No se pudo cargar ${url}`);
  const b = await r.arrayBuffer(), largo = new DataView(b).getUint32(0, true), ini = 4 + largo;
  const indice = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, largo))), geos = {};
  for (const [nombre, { n, i, min, lado, v, ix }] of Object.entries(indice)) {
    const vs = new Uint8Array(n * 12), is = new Uint8Array(i * 4);
    MeshoptDecoder.decodeVertexBuffer(vs, n, 12, new Uint8Array(b, ini + v[0], v[1]));
    MeshoptDecoder.decodeIndexBuffer(is, i, 4, new Uint8Array(b, ini + ix[0], ix[1]));
    const u16 = new Uint16Array(vs.buffer), i8 = new Int8Array(vs.buffer), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), des = new Uint8Array(n * 2);
    for (let k = 0; k < n; k++) {
      for (let c = 0; c < 3; c++) { pos[k * 3 + c] = min[c] + u16[k * 6 + c] / 65535 * lado; nor[k * 4 + c] = i8[k * 12 + 8 + c]; }
      des[k * 2] = vs[k * 12 + 6]; des[k * 2 + 1] = vs[k * 12 + 7];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('desgaste', new THREE.BufferAttribute(des, 2, true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(is.buffer), 1));
    geos[nombre] = g;
  }
  return geos;
}

const RUIDO = /* glsl */`
float hs(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float rd(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return rd(p)*.5 + rd(p*2.03+1.7)*.25 + rd(p*4.1+5.1)*.15 + rd(p*8.3+9.2)*.1; }
`;
// Cada material recibe: p (posición en metros), som (0 tapado, 1 abierto), fil (0 hueco, .5 liso, 1 filo), pix (tamaño del píxel en metros).
// alt() es la altura del relieve; el resto escribe col, rug y met.
const TIPOS = {
  hueso: { alt: `return fb(p*70.+3.)*.0011*nit(70.) + fb(p*14.)*.0016 - smoothstep(.66,.85, rd(p*330.))*.00022*nit(330.);`, pinta: `
    float a = fb(p*14.), b = fb(p*70.+3.), poro = smoothstep(.62,.8, rd(p*330.))*nit(330.);
    col = mix(vec3(.68,.55,.34), vec3(.42,.29,.145), smoothstep(.35,.68,a));
    col = mix(col, vec3(.84,.75,.55), smoothstep(.52,.74,fil)*.8);
    col *= mix(.65, 1.12, b);
    col = mix(col, vec3(.085,.045,.02), clamp((1.-smoothstep(.2,.86,som))*.95 + (1.-smoothstep(.22,.48,fil))*.6, 0., .95));
    col = mix(col, vec3(.16,.09,.045), poro*.35);
    rug = mix(.42,.72,b); met = 0.;` },
  acero: { alt: `float o = oxi(p, som, fil), c = fb(p*210.); return o*(.4+c)*.0011*nit(210.) + fb(p*48.)*.0006 - raya(p)*.00025;`, antes: `
    float raya(vec3 p){ return smoothstep(.70,.80, rd(vec3(p.x*46.+p.y*30., p.y*520.-p.x*90., p.z*46.))) * smoothstep(.4,.6,rd(p*22.+8.)) * nit(520.); }
    float oxi(vec3 p, float som, float fil){ return smoothstep(.45,.61, fb(p*9.+3.)*.62 + fb(p*48.)*.38 + (1.-som)*.30 - (fil-.5)*.55 + oxidado); }`, pinta: `
    float a = fb(p*9.+3.), b = fb(p*48.), c = fb(p*210.), ry = raya(p), ox = oxi(p, som, fil);
    vec3 fe = mix(vec3(.16,.17,.185), vec3(.33,.34,.355), b) * (1.-ry*.35);
    fe = mix(fe, vec3(.50,.49,.46), smoothstep(.56,.8,fil)*.8);
    vec3 her = mix(vec3(.13,.045,.02), vec3(.34,.125,.04), smoothstep(.3,.7,c*.6+b*.4)); her = mix(her, vec3(.06,.028,.018), smoothstep(.5,.72,a)*.65);
    col = mix(fe, her, ox) * mix(.25, 1., smoothstep(.1,.75,som));
    met = mix(.92,.1,ox); rug = mix(mix(.36,.54,b)+ry*.15, .88, ox);` },
  madera: { alt: `float v = fb(vec3(p.x*70., p.y*6., p.z*20.)); return v*.0022*nit(140.) - smoothstep(.5,.62, fb(p*12.+4.)*.55+v*.45)*.0008;`, pinta: `
    float veta = fb(vec3(p.x*70., p.y*6., p.z*20.)), a = fb(p*12.+4.), gasto = smoothstep(.52,.64, a*.55+veta*.45 + (fil-.5)*.7 + (1.-som)*.1);
    vec3 pint = mix(vec3(.21,.030,.022), vec3(.10,.014,.013), veta), mad = mix(vec3(.13,.068,.034), vec3(.27,.155,.08), veta);
    col = mix(pint, mad, gasto) * mix(.2,1.,smoothstep(.1,.8,som)); rug = mix(.5,.85,gasto); met = 0.;` },
  cuero: { alt: `return rd(p*260.)*.0006*nit(260.) + fb(p*30.)*.0009;`, pinta: `
    float a = fb(p*30.), b = rd(p*260.); col = mix(vec3(.10,.045,.02), vec3(.20,.10,.045), a); col = mix(col, vec3(.36,.22,.12), smoothstep(.55,.8,fil)*.7) * mix(.3,1.,som);
    rug = mix(.45,.7,b); met = 0.;` },
  tela: { alt: `return sin(p.x*1900.)*sin(p.y*1900.)*.00022*nit(1200.) + fb(p*vec3(26.,9.,26.))*.0035;`, pinta: `
    float a = fb(p*8.), b = fb(p*45.), h = sin(p.x*1900.)*sin(p.y*1900.)*nit(1200.); col = tinte * mix(.5,1.25,a) * mix(.75,1.15,b) * (1.+h*.10); col = mix(col, vec3(.05,.035,.025), smoothstep(.5,.75,fb(p*5.+9.))*.45);
    col *= mix(.34, 1., smoothstep(.05,.9,som)); col = mix(col, tinte*1.7+.02, smoothstep(.55,.8,fil)*.4); rug = .92; met = 0.;` },
  suelo: { alt: `return (fb(p*3.)*.05 + fb(p*17.)*.02*nit(30.));`, pinta: `
    float a = fb(p*.35), b = fb(p*2.6), c = fb(p*14.), cam = smoothstep(.35,.62, fil + (b-.5)*.3);
    vec3 pasto = mix(vec3(.075,.105,.030), vec3(.200,.230,.070), a*.6+c*.45); pasto = mix(pasto, vec3(.17,.135,.08), smoothstep(.55,.75,b)*.6);
    vec2 q = p.xz*2.6; q.x += mod(floor(q.y),2.)*.5; vec2 fq = abs(fract(q)-.5); float ju = smoothstep(.36,.5,max(fq.x,fq.y)); vec3 losa = mix(vec3(.20,.195,.18), vec3(.33,.32,.29), hs(vec3(floor(q),1.))*.7+c*.3) * (1.-ju*.45*nit(6.));
    col = mix(pasto, losa, cam) * mix(.35,1.,som); rug = .95; met = 0.;` },
  corteza: { alt: `return fb(p*vec3(30.,7.,30.))*.03*nit(40.);`, pinta: `float a = fb(p*vec3(26.,6.,26.)); col = mix(vec3(.055,.04,.03), vec3(.17,.13,.095), a) * mix(.4,1.,som); rug = .95; met = 0.;` },
  piedra: { alt: `float j = junta(p)*ladrillo; return (fb(p*6.*grano)*.02 + fb(p*26.*grano)*.008*nit(80.*grano) - j*.03)/grano;`, antes: `
    float lado(vec3 p){ return abs(vNorO.x)>abs(vNorO.z)?p.z:p.x; }
    float junta(vec3 p){ float h = floor(p.y*3.2*grano), jx = abs(fract(lado(p)*1.7*grano + mod(h,2.)*.5)-.5), jy = abs(fract(p.y*3.2*grano)-.5); return max(smoothstep(.48,.5,jx), smoothstep(.45,.5,jy)) * (1.-step(.75,abs(vNorO.y))) * nit(20.*grano); }`, pinta: `
    float a = fb(p*1.1*grano), b = fb(p*6.*grano), h = floor(p.y*3.2*grano), tono = hs(vec3(h, floor(lado(p)*1.7*grano + mod(h,2.)*.5), 3.));
    col = tinte * mix(.55,1.35,a*.5+b*.5) * mix(1., .75+tono*.5, ladrillo); col = mix(col, tinte*1.9+.03, smoothstep(.54,.75,fil)*.6);
    col *= 1.-junta(p)*ladrillo*.55; col = mix(col, vec3(.10,.13,.045), smoothstep(.52,.68,b*.6+a*.4)*smoothstep(-.1,.7,vNorO.y)*musgo); col *= mix(.22,1.,smoothstep(.08,.8,som));
    rug = mix(.72,.95,b); met = 0.;` },
};
export function matHorneado(tipo, { tinte = 0xffffff, oxidado = 0, grano = 1, ladrillo = 0, musgo = 0, relieve = 1, escala = 1, sinDatos, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial(o);
  // Los valores van como uniformes para que todos los materiales de un tipo compartan el mismo programa.
  const u = { tinte: { value: new THREE.Color(tinte) }, oxidado: { value: oxidado }, grano: { value: grano }, ladrillo: { value: ladrillo }, musgo: { value: musgo }, uEsc: { value: escala }, uRel: { value: relieve / escala * (sinDatos === 'uv' ? escala : 1) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${sinDatos === true ? '' : 'attribute vec2 desgaste;'}\nuniform float uEsc; varying vec2 vDes; varying vec3 vPosO; varying vec3 vNorO;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvDes = ${sinDatos === true ? 'vec2(1., .5)' : 'desgaste'}; vPosO = ${sinDatos === 'uv' ? 'vec3(uv * uEsc, 0.)' : 'position * uEsc'}; vNorO = normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vDes; varying vec3 vPosO; varying vec3 vNorO;\nuniform vec3 tinte; uniform float oxidado, grano, ladrillo, musgo, uRel;\n${RUIDO}
      float gPix = 0.; float nit(float f){ return 1.-smoothstep(.25,.8,gPix*f); }
      ${TIPOS[tipo].antes || ''}
      float alt(vec3 p, float som, float fil){ ${TIPOS[tipo].alt} }
      vec3 relieve(vec3 pos, vec3 n, vec2 h, float cara){ vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy,n), r2 = cross(n,sx); float d = dot(sx,r1)*cara; vec3 g = sign(d)*(h.x*r1 + h.y*r2); return normalize(abs(d)*n - g); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 p = vPosO, col = vec3(1.); float som = vDes.x, fil = vDes.y, rug = .5, met = 0.; vec3 pdx = dFdx(p), pdy = dFdy(p); gPix = max(length(pdx), length(pdy));\n{${TIPOS[tipo].pinta}}\ndiffuseColor.rgb *= col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rug;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nfloat a0 = alt(p,som,fil); normal = relieve(-vViewPosition, normal, vec2(alt(p+pdx,som,fil)-a0, alt(p+pdy,som,fil)-a0) * uRel, faceDirection);`)
      .replace('#include <aomap_fragment>', 'float so = smoothstep(0., .85, som); reflectedLight.indirectDiffuse *= so; reflectedLight.indirectSpecular *= so*so; reflectedLight.directDiffuse *= mix(.45, 1., so); reflectedLight.directSpecular *= so;');
  };
  m.customProgramCacheKey = () => `horneado-${tipo}-${sinDatos || ''}`;
  return m;
}
export const GLSL_RUIDO = RUIDO;
