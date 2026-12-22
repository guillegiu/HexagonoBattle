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
  // aj: x labios, y delineado, z barba afeitada, w unidades de cabeza (1) o de cuerpo (0)
  piel: { alt: `return (fb(p*vec3(420.))*.00016*nit(420.) + fb(p*60.)*.0003)*mix(1.,.3,aj.w);`, pinta: `
    float a = fb(p*22.), b = fb(p*110.), sang = smoothstep(.3,.75,a);
    col = tinte * mix(.84,1.12,b*.5+a*.5); col = mix(col, tinte*vec3(1.06,.80,.74), sang*.35);
    col = mix(col, tinte*tinte*vec3(.85,.42,.34), clamp((1.-smoothstep(.25,.9,som))*.85 + (1.-smoothstep(.30,.48,fil))*.35, 0., .9));
    col = mix(col, tinte*1.16+.012, smoothstep(.53,.75,fil)*.45); rug = mix(.50,.64,b);
    if (aj.w > .5) { vec3 q = p/uEscF; float ax = abs(q.x);
      float boca = 1.-smoothstep(.75,1.1,length(vec2(ax/.118,(q.y+.334)/.047))); col = mix(col, tinte*vec3(.80,.36,.33), boca*aj.x*step(.2,q.z)); rug = mix(rug,.42,boca*aj.x);
      vec2 o = vec2(ax-.142,q.y+.03); float oj = length(o*vec2(1.,1.55)); col = mix(col, vec3(.018,.014,.013), (1.-smoothstep(.082,.108,oj + max(0.,o.y)*.1))*step(.15,q.z)*aj.y);
      col = mix(col, vec3(.018,.014,.013), aj.y*step(1.5,aj.y+.6)*(1.-smoothstep(.008,.014,abs(q.y+.045+(ax-.2)*.12)))*step(.2,ax)*step(ax,.315)*step(0.,q.z));
      float ba = smoothstep(-.2,-.33,q.y+max(0.,ax-.2)*-.9)*(1.-boca)*step(-.05,q.z)*smoothstep(-.75,-.6,q.y); col = mix(col, tinte*vec3(.52,.50,.52), ba*aj.z*(.75+.25*rd(p*900.)));
      col *= mix(1.,.86, 1.-smoothstep(.07,.16,oj)); }
    met = 0.;` },
  metal: { alt: `return fb(p*34.)*.0011 + fb(p*150.)*.0003*nit(150.);`, pinta: `
    float a = fb(p*16.), b = fb(p*70.), s = smoothstep(.62,.70, fb(p*42.+7.))*aj.x; col = tinte * mix(.80,1.12,a);
    col = mix(col, tinte*.35+.03, s*.6); col = mix(col, tinte*vec3(.16,.11,.08), (1.-aj.y)*clamp((1.-smoothstep(.15,.8,som))*.95 + (1.-smoothstep(.28,.47,fil))*.65,0.,.95)); col = mix(col, min(tinte*1.5+.06,vec3(1.)), (1.-aj.y)*smoothstep(.54,.78,fil)*.75);
    met = mix(1.,.6,max(s,aj.y)); rug = mix(.24,.42,b)+s*.25+(1.-som)*.2*(1.-aj.y);` },
  // aj: x tamaño, y hilera alternada por ángulo (1) o plano (0)
  escamas: { alt: `return esca(p).x*.0045;`, antes: `
    vec3 esca(vec3 p){ float u = aj.y>.5 ? atan(p.x,p.z)*.16 : p.x; vec2 q = vec2(u, -p.y)*aj.x; float best = 9., id = 0.; for(int k=0;k<2;k++){ float r = floor(q.y)-float(k); float cx = floor(q.x + mod(r,2.)*.5)+.5-mod(r,2.)*.5; vec2 d = vec2(q.x-cx, q.y-r-.35); float l = length(d*vec2(1.,.82)); if(l<.62 && best>8.){ best = l; id = hs(vec3(cx,r,2.)); } } float bo = smoothstep(.62,.50,best); return vec3((1.-best)*bo*step(best,8.), id, bo*step(best,8.)); }`, pinta: `
    vec3 e = esca(p); float b = fb(p*60.); col = tinte*mix(.72,1.15,e.y)*mix(.85,1.1,b); col = mix(col, tinte2, (1.-e.z)*.85*nit(aj.x*3.)); col = mix(col, tinte*1.45+.05, smoothstep(.40,.54,e.x)*(1.-smoothstep(.54,.75,e.x))*.45); col *= mix(.2,1.,smoothstep(.1,.8,som)); met = 1.; rug = mix(.28,.42,b)+(1.-e.z)*.3;` },
  mallas: { alt: `return ani(p)*.0016*nit(220.);`, antes: `
    float ani(vec3 p){ vec2 q = vec2(abs(vNorO.x)>.75?p.z:p.x, p.y)*vec2(105.,120.); float r = 0.; for(int k=0;k<2;k++){ vec2 s = q+vec2(.5,.5)*float(k); vec2 f = fract(s)-.5; r = max(r, 1.-smoothstep(.05,.17,abs(length(f)-.38))); } return r; }`, pinta: `
    float r = mix(.55, ani(p), nit(220.)), b = fb(p*40.); col = mix(tinte*.10, tinte, r)*mix(.8,1.1,b)*mix(.25,1.,som); met = .95; rug = .42;` },
  // Dos colores en franjas: aj.x franjas por unidad, aj.y proporción, aj.z eje (0 y, 1 x), aj.w metal del segundo
  rayado: { alt: `return smoothstep(.0,.12,abs(ry2(p)))*.0012;`, antes: `float ry2(vec3 p){ return abs(fract((aj.z>.5?p.x:p.y)*aj.x)-.5)*2.-aj.y; }`, pinta: `
    float s = smoothstep(-.04,.04,ry2(p)), b = fb(p*50.), a = fb(p*12.); col = mix(tinte2,tinte,s)*mix(.8,1.15,b*.5+a*.5)*mix(.22,1.,smoothstep(.05,.85,som)); col = mix(col, col*1.35+.02, smoothstep(.54,.78,fil)*.5); met = (1.-s)*aj.w; rug = mix(.35,.7,s);` },
  // Tela lisa y limpia, con ribete según 'fil' bajo; aj.x saturación del pliegue
  pano: { alt: `return sin(p.x*1700.)*sin(p.y*1700.)*.00012*nit(1100.) + fb(p*vec3(30.,10.,30.))*.0022;`, pinta: `
    float a = fb(p*7.), b = fb(p*50.), h = sin(p.x*1700.)*sin(p.y*1700.)*nit(1100.); col = tinte*mix(.80,1.15,a)*mix(.9,1.08,b)*(1.+h*.05); col *= mix(vec3(.30,.25,.30), vec3(1.), smoothstep(.05,.85,som)); col = mix(col, tinte*1.25+.015, smoothstep(.54,.8,fil)*.45); rug = .82; met = 0.;` },
  // Rombos bordados: tinte fondo, tinte2 hilo; aj.x tamaño
  brocado: { alt: `return bro(p)*.0009;`, antes: `float bro(vec3 p){ vec2 q = vec2(atan(p.x,p.z)*.17, p.y)*aj.x; vec2 f = abs(fract(q)-.5), g = abs(fract(q+.5)-.5); float d = f.x+f.y, e = g.x+g.y; float l = (1.-smoothstep(.03,.06,abs(d-.40)))+(1.-smoothstep(.02,.05,abs(d-.27)))+(1.-smoothstep(.07,.10,d))+(1.-smoothstep(.02,.05,abs(e-.12))); return clamp(l,0.,1.)*nit(aj.x*8.); }`, pinta: `
    float s = bro(p), a = fb(p*9.), b = fb(p*60.); col = mix(tinte*mix(.75,1.15,a), tinte2, s*.85)*mix(.85,1.1,b); col *= mix(.25,1.,smoothstep(.05,.85,som)); col = mix(col, col*1.3+.02, smoothstep(.54,.8,fil)*.4); met = s*.55; rug = mix(.75,.4,s);` },
  jaguar: { alt: `return fb(p*vec3(160.,60.,160.))*.0014*nit(160.);`, pinta: `
    vec3 q = p*aj.x; vec3 c0 = floor(q); float m1 = 9., m2 = 9.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int l=-1;l<=1;l++){ vec3 g = c0+vec3(i,j,l); vec3 o = g+.2+.6*vec3(hs(g),hs(g+7.),hs(g+13.)); float d = length(q-o); if(d<m1){ m2=m1; m1=d; } else m2=min(m2,d); }
    float n = rd(q*3.2), an = (1.-smoothstep(.06,.11,abs(m1-.30+(n-.5)*.16)))*step(.30,rd(q*2.1+4.)), b = fb(p*vec3(120.,40.,120.)); col = mix(tinte, tinte2, smoothstep(.25,.7,fb(p*6.)))*mix(.75,1.15,b); col = mix(col, tinte*.55, (1.-smoothstep(.18,.26,m1))*.55); col = mix(col, vec3(.022,.014,.010), an); col *= mix(.3,1.,som); rug = .8; met = 0.;` },
  pelo: { alt: `return heb(p)*.0045;`, antes: `float heb(vec3 p){ vec3 q = p/uEscF; float a = aj.x>.5 ? q.x*3. : atan(q.x,q.z+.1); return rd(vec3(a*42., q.y*3.2+rd(q*4.)*1.5, 1.))*.6 + rd(vec3(a*120., q.y*6., 5.))*.4*nit(260.); }`, pinta: `
    float h = heb(p); col = mix(tinte*.35, tinte*1.35, h)*mix(.35,1.,smoothstep(.1,.85,som)); col += tinte*.5*pow(h,6.); rug = mix(.62,.38,h); met = 0.;` },
  // aj.x tejas por metro, aj.y 1 si la pendiente corre en z
  teja: { alt: `return tej(p).x*.05*smoothstep(.3,.5,vNorO.y);`, antes: `vec3 tej(vec3 p){ float n = step(abs(vNorO.z),abs(vNorO.x)); float u = mix(p.x,p.z,n)*aj.x, v = p.y*aj.x*1.1; float f = fract(u)-.5, fila = floor(v); return vec3(sqrt(max(0.,.25-f*f))*1.6 + (1.-fract(v))*.35, hs(vec3(floor(u),fila,n)), smoothstep(.36,.5,abs(f)) + (1.-smoothstep(.0,.12,fract(v)))); }`, pinta: `
    vec3 t = tej(p); float ny = abs(normalize(cross(dFdx(p),dFdy(p))).y); float s = smoothstep(.12,.3,ny)*(1.-aj.y*smoothstep(.955,.98,abs(vNorO.y))), a = fb(p*2.), k = nit(aj.x*5.); col = tinte*mix(1.,mix(.72,1.2,t.y),k)*mix(.8,1.12,a)*(1.-clamp(t.z,0.,1.)*.45*k*s); col = mix(col, tinte2, (1.-s)*aj.z); col *= mix(.25,1.,smoothstep(.05,.8,som)); rug = .78-aj.w*.35; met = 0.;` },
  hojas: { alt: `return fb(p*9.*aj.x)*.09/aj.x;`, pinta: `
    float a = fb(p*3.*aj.x), b = fb(p*13.*aj.x+3.); col = mix(tinte, tinte2, smoothstep(.3,.72,b*.6+a*.4)); col *= mix(.38,1.12,smoothstep(.15,.95,som))*mix(.8,1.,smoothstep(-.6,.6,vNorO.y)); col = mix(col, tinte2*1.25, smoothstep(.55,.8,fil)*.45); rug = .85; met = 0.;` },
  // Terreno: tinte pasto, tinte2 seco, tinte3 camino; aj.x losas (0 a 1)
  terreno: { alt: `return fb(p*3.)*.05 + fb(p*17.)*.02*nit(30.);`, pinta: `
    float a = fb(p*.35), b = fb(p*2.6), c = fb(p*14.), cam = smoothstep(.35,.62, fil + (b-.5)*.3); vec3 pasto = tinte*mix(.62,1.3,a*.5+c*.5); pasto = mix(pasto, tinte2*mix(.75,1.2,c), smoothstep(.46,.68,b*.5+a*.5)*aj.y);
    vec2 q = p.xz*1.9; q.x += mod(floor(q.y),2.)*.5; vec2 fq = abs(fract(q)-.5); float ju = smoothstep(.42,.5,max(fq.x,fq.y))*nit(6.); vec3 losa = tinte3*mix(.82,1.14,mix(b, hs(vec3(floor(q),1.))*.7+c*.3, aj.x))*(1.-ju*.35*aj.x); col = mix(pasto, losa, cam)*mix(.35,1.,som); rug = .95; met = 0.;` },
  // Soldadito lejano, pintado por alturas: tinte armadura, tinte2 tela, tinte3 casco; aj.x piel, aj.y altura de la pollera
  mini: { alt: `return 0.;`, pinta: `
    float cr = smoothstep(1.60,1.62,p.y), ca = step(1.755,p.y); vec3 piel = mix(vec3(.62,.36,.22), vec3(.16,.30,.07), aj.x); col = mix(tinte2, tinte, step(aj.y,p.y)); col = mix(col, vec3(.12,.06,.03), step(abs(p.y-aj.y),.03));
    col = mix(col, piel, step(abs(p.x),.6)*step(.17,p.z)*step(1.08,p.y)*step(p.y,1.6)*step(p.x,.25)); col = mix(col, mix(tinte3, piel, step(.07,p.z)*(1.-ca)), step(1.545,p.y)); float as = step(length(p.xz-vec2(-.2,.27)),.034); col = mix(col, p.y>2.14?vec3(.6):vec3(.16,.08,.04), as); if (aj.w>.5) col = p.y>.5?tinte2:mix(piel,vec3(.10,.05,.03),step(p.y,.32)); col *= mix(.35,1.05,som); rug = .7; met = 0.;` },
  piedra: { alt: `float j = junta(p)*ladrillo; return (fb(p*6.*grano)*.02 + fb(p*26.*grano)*.008*nit(80.*grano) - j*.03)/grano;`, antes: `
    float lado(vec3 p){ return abs(vNorO.x)>abs(vNorO.z)?p.z:p.x; }
    float junta(vec3 p){ float h = floor(p.y*3.2*grano), jx = abs(fract(lado(p)*1.7*grano + mod(h,2.)*.5)-.5), jy = abs(fract(p.y*3.2*grano)-.5); return max(smoothstep(.48,.5,jx), smoothstep(.45,.5,jy)) * (1.-step(.75,abs(vNorO.y))) * nit(20.*grano); }`, pinta: `
    float a = fb(p*1.1*grano), b = fb(p*6.*grano), h = floor(p.y*3.2*grano), tono = hs(vec3(h, floor(lado(p)*1.7*grano + mod(h,2.)*.5), 3.));
    col = tinte * mix(.55,1.35,a*.5+b*.5) * mix(1., .75+tono*.5, ladrillo); col = mix(col, tinte*1.9+.03, smoothstep(.54,.75,fil)*.6);
    col *= 1.-junta(p)*ladrillo*.55; col = mix(col, vec3(.10,.13,.045), smoothstep(.52,.68,b*.6+a*.4)*smoothstep(-.1,.7,vNorO.y)*musgo); col *= mix(.22,1.,smoothstep(.08,.8,som));
    rug = mix(.72,.95,b); met = 0.;` },
};
export function matHorneado(tipo, { tinte = 0xffffff, tinte2 = 0x000000, tinte3 = 0x000000, aj = [0, 0, 0, 0], oxidado = 0, grano = 1, ladrillo = 0, musgo = 0, relieve = 1, escala = 1, sinDatos, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial(o);
  // Los valores van como uniformes para que todos los materiales de un tipo compartan el mismo programa.
  const u = { tinte: { value: new THREE.Color(tinte) }, tinte2: { value: new THREE.Color(tinte2) }, tinte3: { value: new THREE.Color(tinte3) }, aj: { value: new THREE.Vector4(...aj) }, uEscF: { value: escala }, oxidado: { value: oxidado }, grano: { value: grano }, ladrillo: { value: ladrillo }, musgo: { value: musgo }, uEsc: { value: escala }, uRel: { value: relieve / escala * (sinDatos === 'uv' ? escala : 1) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${sinDatos === true ? '' : 'attribute vec2 desgaste;'}\nuniform float uEsc; varying vec2 vDes; varying vec3 vPosO; varying vec3 vNorO;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvDes = ${sinDatos === true ? 'vec2(1., .5)' : 'desgaste'}; vPosO = ${sinDatos === 'uv' ? 'vec3(uv * uEsc, 0.)' : 'position * uEsc'}; vNorO = normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vDes; varying vec3 vPosO; varying vec3 vNorO;\nuniform vec3 tinte, tinte2, tinte3; uniform vec4 aj; uniform float uEscF; uniform float oxidado, grano, ladrillo, musgo, uRel;\n${RUIDO}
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
