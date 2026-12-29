// Cómo se ven los mails. Van con tablas y estilos en cada etiqueta, que es lo que entienden Gmail, Outlook y los demás.
// Las imágenes están en public/correo y se piden a la página publicada; sin ellas el mail se entiende igual.
const TEXTOS = {
  crear: { asunto: 'Tu isla te espera: terminá de crear tu cuenta', antes: 'Elegí tu nombre y tu clave, y entrá a jugar.', titulo: 'Tu isla te espera', texto: 'Falta un paso para entrar a Hextorium: elegí tu nombre y tu clave.', boton: 'Crear mi cuenta', cofre: true },
  clave: { asunto: 'Elegí una clave nueva para Hextorium', antes: 'Con este enlace elegís otra clave.', titulo: 'Volvé a entrar', texto: 'Pediste cambiar la clave de tu cuenta. Elegí una nueva y seguí donde habías dejado.', boton: 'Elegir otra clave' },
  sumar: { asunto: 'Confirmá tu mail en Hextorium', antes: 'Un toque y tu mail queda en tu cuenta.', titulo: 'Confirmá tu mail', texto: 'Con este mail vas a poder entrar a tu cuenta y recuperar tu clave si la olvidás.', boton: 'Confirmar mi mail' },
};
const NOTA = 'El enlace sirve una sola vez y vence en 24 horas. Si no lo pediste, no hace falta que hagas nada.';
const LETRA = "font-family:Georgia,'Times New Roman',serif";

export function armarCorreo(tipo, enlace, sitio) {
  const t = TEXTOS[tipo], img = (n, ancho, alto, dice) => `<img src="${sitio}/correo/${n}.jpg?v=2" width="${ancho}" height="${alto}" alt="${dice}" style="display:block;width:100%;max-width:${ancho}px;height:auto;border:0;${LETRA};font-size:34px;font-weight:bold;color:#f2bd4b;text-align:center">`;
  const cofre = !t.cofre ? '' : `<tr><td style="background:#211810;padding:0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="42%" valign="middle" style="padding:0">${img('cofre', 236, 210, '')}</td>
<td valign="middle" style="padding:20px 26px 20px 18px;${LETRA}"><p style="margin:0 0 6px;font-size:21px;line-height:1.2;font-weight:bold;color:#f2bd4b">Tenés 3 cofres gratis</p><p style="margin:0;font-size:16px;line-height:1.45;color:#f5ebd3">Cada uno trae 5 objetos y te esperan en tu cuenta. Después llega otro cada semana.</p></td></tr></table></td></tr>`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${t.asunto}</title></head>
<body style="margin:0;padding:0;background:#17110b"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${t.antes}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#17110b" style="background:#17110b"><tr><td align="center" style="padding:24px 12px 32px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;border-collapse:separate;border:3px solid #b8934f;background:#f5e6bd">
<tr><td style="padding:0;background:#17323c">${img('isla', 560, 261, 'Hextorium')}</td></tr>
<tr><td align="center" bgcolor="#f5e6bd" style="padding:34px 30px 32px;background:#f5e6bd;${LETRA};color:#2a1d0e">
<h1 style="margin:0 0 12px;font-size:32px;line-height:1.15;color:#2a1d0e">${t.titulo}</h1>
<p style="margin:0 auto 26px;max-width:400px;font-size:18px;line-height:1.5;color:#2a1d0e">${t.texto}</p>
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td bgcolor="#8a2a18" style="background:#8a2a18;border-radius:4px"><a href="${enlace}" style="display:inline-block;padding:17px 38px;${LETRA};font-size:20px;line-height:1.2;font-weight:bold;color:#fff2d2;text-decoration:none">${t.boton}</a></td></tr></table></td></tr>
${cofre}
<tr><td bgcolor="#e8cf97" style="padding:20px 30px 22px;background:#e8cf97;${LETRA};font-size:14px;line-height:1.5;color:#4a3418"><p style="margin:0 0 10px">${NOTA}</p><p style="margin:0">Si el botón no funciona, copiá esta dirección en tu navegador:<br><a href="${enlace}" style="color:#7a2415;word-break:break-all">${enlace}</a></p></td></tr>
</table></td></tr></table></body></html>`;
  const text = [t.titulo, t.texto, `${t.boton}: ${enlace}`, ...(t.cofre ? ['Te esperan 3 cofres gratis con 5 objetos cada uno. Después llega otro cada semana.'] : []), NOTA].join('\n\n');
  return { subject: t.asunto, html, text };
}
