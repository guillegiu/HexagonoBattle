# Cuentas, tienda y salas: mapa del trabajo

Rama `cuentas`. La rama `libre` es el juego de siempre, sin cuentas, para probar cosas nuevas.

## Qué hay

| Parte | Estado | Dónde |
|---|---|---|
| Entrar es obligatorio: sin sesión no se juega, ni solo ni en salas. Invitaciones y accesos (beta cerrada) | Hecho | `servidor/cuentas.mjs`, `src/cuenta.js` |
| Ventana grande con perfil, historial, colección, tienda y ajustes | Hecho | `src/cuenta.js`, `src/cuenta.css` (`.salon`) |
| Portada sin imperio, con escenas 3D para elegir (Assets, "Portada del juego") | Hecho: la de todos es la isla al amanecer | `src/vista/portadas.js` |
| Assets: solo lo ve un administrador o quien pasó por `/admin` | Hecho | `puedeAssets` en `src/ui.js` |
| Perfil de otros jugadores y buscador, por usuario o por mail completo (el mail nunca se muestra) | Hecho | `src/cuenta.js` |
| Tienda: abre los cofres gratis de cada día. Colección: lo propio arriba y lo bloqueado abajo; al tocar algo bloqueado se ve qué trae y se crea pagando polvo | Hecho | `src/tienda.js`, `src/juego/catalogo.js`, `src/tesoro.js` |
| Polvo de hextorium (adentro del código, `hexans`). Un repetido se convierte en un montón de polvo en 3D | Hecho | `HACER.polvo` en `src/vista/objetos3d.js`, `mostrarPolvo` en `src/tienda.js` |
| Todo en 3D: miniaturas vivas y vitrina grande con partes para probar | Hecho | `src/vista/estante.js`, `src/vista/escaparate.js`, `src/vista/escenarios.js`, `src/vista/encuadre.js` |
| Un administrador puede usar todos los objetos del catálogo, sin que cuenten como suyos en el mercado | Hecho | `objetosDe` en `servidor/cuentas.mjs` |
| Control de mercado: en Assets, solo administradores. Una tilde saca un objeto de los cofres, de lo que se puede crear y de la vista; quien ya lo tenía lo ve temporalmente bloqueado. Quedan siempre 5 prendidos de cada rareza | Hecho | `src/mercado.js`, `servidor/cuentas.mjs` (tabla `apagados`) |
| Retratos: 37 para crear o que salgan en cofres, más las caras de los imperios propios | Hecho | `src/vista/retratos.js`, `public/retratos/` |
| Compra con dinero real | No hay: el polvo se gana jugando o convirtiendo repetidos | |
| Foto de perfil en grande, la propia y la de otros | Hecho | `htmlFoto` en `src/cuenta.js` |
| Salas: crear y buscar en una ventana, privadas, código | Hecho | `src/ui.js`, `servidor/salas.mjs` |
| Salas: el anfitrión acepta o rechaza a quien pide entrar, invita amigos, y elige si todos ven sus mismas skins | Hecho | `servidor/salas.mjs`, `src/ui.js` (`htmlSala`) |
| La mesa es siempre de 4. Contra bots, tres bots. En una sala, de 2 a 4 personas y los bots completan | Hecho | `servidor/salas.mjs` (`ajustarBots`), `src/ui.js` |
| Varios jugadores con el mismo imperio. El color nunca se repite | Hecho | `servidor/salas.mjs` |
| Amigos y avisos: solicitudes, estado de cada amigo, campana con contador y cartel al llegar | Hecho | `servidor/social.mjs`, `src/cuenta.js`, `src/social.css` |
| Términos y condiciones: se aceptan al crear la cuenta, y quien ya tenía una los acepta al entrar | Hecho. Es un borrador en palabras simples: falta que lo revise un abogado | `src/juego/terminos.js` |
| Ajustes en tres solapas: cómo te ven, cómo entrás y tu cuenta (sesiones, términos, borrar la cuenta) | Hecho | `htmlAjustes` en `src/cuenta.js` |
| Retirar un objeto para siempre: se le saca a quien lo tenía y se le devuelve el 100 % de su costo, con un aviso | Hecho | `src/mercado.js`, `servidor/cuentas.mjs` (tablas `retirados` y `catalogo`) |
| Volver a una partida, y que otro la siga llevando | Hecho | `src/main.js`, `servidor/salas.mjs` |
| Ventana única para todos los avisos y opciones | Hecho | `src/ventana.js`, `src/ventana.css` |

El historial es una lista corrida, sin filtros: un renglón por partida, y al tocarlo se abre el detalle. La colección no muestra cuánto falta del total.

## Economía

- Siempre libres: Anukar, Valtoria, Shenru, Ixara e Indrala. Nada de lo que se compra da ventaja.
- Precios, de menor a mayor: caritas 200 a 500 (cada una es un objeto aparte: enojo, risa, tristeza, confusión o cansancio de un imperio), retratos comunes 400 a 900, retratos especiales hasta 6.000, fichas 500 a 1.000, hexágonos 600 a 6.000, dados comunes 500, grabados y con números 900 y especiales 1.500 a 7.000, amenazas 1.600 a 7.500, mapas 8.000 a 14.000, imperios 18.000.
- Son 117 objetos: crearlos todos cuesta 370.700 de polvo.
- Cofre: 5 objetos. Llega uno gratis por día, a la medianoche de Argentina, aunque no se entre; se juntan hasta 30 y cada uno avisa. Comprarlos (con dinero, no con polvo) todavía no está habilitado. Común 68 %, raro 22 %, épico 8,5 %, legendario 1,5 %. El quinto es raro o mejor. Tras 15 cofres sin legendario, el siguiente lo trae.
- Repetidos: se guardan hasta que el jugador los convierte en polvo, al abrir el cofre o desde la colección. Valen 60, 150, 450 o 1.800 según la rareza. Un cofre todo repetido deja unos 1.000 de polvo.
- Se gana jugando: con amigos 250 por ganar y 100 por terminar; contra bots 60 y 25. Hay topes por día.
- Todo está en `src/juego/catalogo.js`. Después de tocar un número: `node pruebas/economia.mjs`.

El sorteo, los precios y los saldos los decide el servidor. El navegador solo muestra.

## Reconexión

- En la espera de una sala, el lugar se guarda 45 segundos.
- En plena partida, quien se va o se corta conserva su lugar y figura desconectado. En sus turnos se lo espera 20 segundos y después pasan solos. Si llevaba la partida, sigue otra persona.
- Al crear la cuenta se reciben 3 cofres, y después llega 1 por semana. Con `COFRES=cerrados` en las variables del servidor no llegan nuevos; los que cada uno tiene se abren igual. Comprarlos todavía no está habilitado.
- Lo que sale de un cofre figura como nuevo en la colección hasta que se mira su solapa (`objetos.visto`).
- Al volver a la aplicación se le ofrece entrar de nuevo a la partida en curso, desde cualquier navegador con su cuenta.
- Si no vuelve antes de que termine (o se van todos), pierde 100 de polvo (`PREMIOS.sala.abandono`), nunca debajo de cero, y le llega un aviso. Contra bots no se pierde nada.
- La partida corre en el navegador del anfitrión. Si se corta, los demás esperan 60 segundos y después la lleva otro.
- Si se cortan todos, la sala espera 5 minutos.
- Si el servidor se reinicia (por ejemplo, al publicar), las salas siguen: se guardan en la base a cada segundo si cambiaron y se recuperan al arrancar. Cada navegador vuelve solo. Durante los primeros 20 segundos nadie figura ausente, y a quien se le cortó por el reinicio no se le cobra si la partida queda sin nadie. Si el servidor estuvo apagado más de 30 minutos, ya no se retoman. Lo prueba `pruebas/reinicio.mjs`.

## Railway, antes de publicar las cuentas

1. Hecho: volumen `cuentas` montado en `/data`. Si al publicar la construcción queda trabada, relanzar la última que anduvo.
2. Dejarlo en una sola réplica: los volúmenes no admiten más.
3. Hecho: copias diarias y semanales.
4. Publicar la rama. En los registros aparece un enlace `/#alta=...`: con ese se crea el administrador, una sola vez.
5. Desde "Accesos a la beta" se crean las invitaciones. Ahí se ven también las cuentas creadas, con su fecha y sus cofres, y se les pueden regalar cofres (de 1 a 100 por vez). Los regalados pueden pasar el tope de los diarios.

## Amigos, avisos y términos

- Los avisos se miran cada 40 segundos en el menú, y llegan al instante a quien tiene abierta la pantalla de salas. En plena partida no se muestran.
- Quien fue rechazado sigue viendo "Solicitud enviada", y aunque insista no vuelve a molestar.
- Si se borra un objeto del código, el servidor lo nota al arrancar y devuelve su costo solo.
- Al cambiar el texto de los términos, subir `version`: todos lo vuelven a aceptar al entrar.

## Registro

- Con mail: se pide un enlace, y con él se eligen nombre y clave. El mismo camino sirve para recuperar la clave. Vence en 24 horas y sirve una vez.
- Con Google o Discord: el servidor comprueba quién es (`servidor/registro.mjs`). Desde Ajustes se conectan, se quitan, y se suma o cambia el mail.
- Las invitaciones de un administrador siguen andando.
- Cada forma aparece en pantalla solo si el servidor de Railway tiene sus variables. Las claves nunca van al repositorio:
  - Mail: `RESEND_API_KEY` y `CORREO_DESDE` (de un dominio verificado en Resend). Tope por día: `CORREO_TOPE`, 80 si no se dice.
  - Google: `GOOGLE_CLIENT_ID`. En Google Cloud, los orígenes autorizados son las direcciones del juego.
  - Discord: `DISCORD_CLIENT_ID` y `DISCORD_CLIENT_SECRET`. La dirección de vuelta es la del juego, terminada en `/`.
  - `SITIOS`: direcciones del juego separadas por comas, si cambian. La primera es la que va en los mails.
- En la computadora de desarrollo esas variables se leen de `.env.local`. Sin correo configurado, el enlace se muestra en la pantalla.

## Falta decidir

- Cobro real: con qué medio, precios definitivos y las reglas de cada país sobre cofres pagos al azar.
- Quien juega contra bots informa su propio resultado, así que se puede falsear. Por eso ahí el premio es bajo y con tope diario. En una sala lo informa el anfitrión.
- Partidas por puntaje.

## Pruebas

`node pruebas/sim.mjs`, `node pruebas/economia.mjs`, `node pruebas/servidor.mjs`, `node pruebas/registro.mjs`, `node pruebas/amigos.mjs`.
