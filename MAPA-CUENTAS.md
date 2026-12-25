# Cuentas, tienda y salas: mapa del trabajo

Rama `cuentas`. La rama `libre` es el juego de siempre, sin cuentas, para probar cosas nuevas.

## Qué hay

| Parte | Estado | Dónde |
|---|---|---|
| Entrar es obligatorio: sin sesión no se juega, ni solo ni en salas. Invitaciones y accesos (beta cerrada) | Hecho | `servidor/cuentas.mjs`, `src/cuenta.js` |
| Ventana grande con perfil, historial, colección, tienda y ajustes | Hecho | `src/cuenta.js`, `src/cuenta.css` (`.salon`) |
| Portada sin imperio, con escenas 3D para elegir (Assets, "Portada del juego") | Hecho: la de todos es la isla al amanecer | `src/vista/portadas.js` |
| Assets: solo lo ve un administrador o quien pasó por `/admin` | Hecho | `puedeAssets` en `src/ui.js` |
| Perfil de otros jugadores y buscador | Hecho | `src/cuenta.js` |
| Tienda: vende solo cofres. Colección: muestra lo propio, y "Craftear" lo que falta, que se crea pagando polvo | Hecho | `src/tienda.js`, `src/juego/catalogo.js`, `src/tesoro.js` |
| Polvo de hexarium (adentro del código, `hexans`). Un repetido se convierte en un montón de polvo en 3D | Hecho | `HACER.polvo` en `src/vista/objetos3d.js`, `mostrarPolvo` en `src/tienda.js` |
| Todo en 3D: miniaturas vivas y vitrina grande con partes para probar | Hecho | `src/vista/estante.js`, `src/vista/escaparate.js`, `src/vista/escenarios.js`, `src/vista/encuadre.js` |
| Control de mercado: en Assets, solo administradores. Una tilde saca un objeto de los cofres, de Craftear y de la vista; quien ya lo tenía lo ve temporalmente bloqueado. Quedan siempre 5 prendidos de cada rareza | Hecho | `src/mercado.js`, `servidor/cuentas.mjs` (tabla `apagados`) |
| Retratos: 37 para crear o que salgan en cofres, más las caras de los imperios propios | Hecho | `src/vista/retratos.js`, `public/retratos/` |
| Compra con dinero real | No hay: el polvo se gana jugando o convirtiendo repetidos | |
| Foto de perfil en grande, la propia y la de otros | Hecho | `htmlFoto` en `src/cuenta.js` |
| Salas: crear y buscar en una ventana, privadas, código | Hecho | `src/ui.js`, `servidor/salas.mjs` |
| Volver a una partida, y que otro la siga llevando | Hecho | `src/main.js`, `servidor/salas.mjs` |
| Ventana única para todos los avisos y opciones | Hecho | `src/ventana.js`, `src/ventana.css` |

El historial es una lista corrida, sin filtros: un renglón por partida, y al tocarlo se abre el detalle. La colección no muestra cuánto falta del total.

## Economía

- Siempre libres: Anukar, Valtoria, Shenru, Ixara e Indrala. Nada de lo que se compra da ventaja.
- Precios, de menor a mayor: caritas y retratos comunes 400 a 900, retratos especiales hasta 6.000, fichas 500 a 1.000, hexágonos 600 a 6.000, dados 1.500 a 7.000, amenazas 1.600 a 7.500, mapas 8.000 a 14.000, imperios 18.000.
- Son 117 objetos: crearlos todos cuesta 370.700 de polvo.
- Cofre: 1.500 de polvo, 5 objetos. Común 60 %, raro 28 %, épico 10 %, legendario 2 %. El quinto es raro o mejor. Tras 15 cofres sin legendario, el siguiente lo trae.
- Repetidos: se guardan hasta que el jugador los convierte en polvo, al abrir el cofre o desde la colección. Valen 60, 150, 450 o 1.800 según la rareza. Un cofre todo repetido deja cerca de dos tercios de lo que costó.
- Se gana jugando: con amigos 250 por ganar y 100 por terminar; contra bots 60 y 25. Hay topes por día.
- Todo está en `src/juego/catalogo.js`. Después de tocar un número: `node pruebas/economia.mjs`.

El sorteo, los precios y los saldos los decide el servidor. El navegador solo muestra.

## Reconexión

- En la espera de una sala, el lugar se guarda 45 segundos.
- En plena partida, un bot juega por quien se cortó hasta que vuelva.
- La partida corre en el navegador del anfitrión. Si se corta, los demás esperan 60 segundos y después la lleva otro.
- Si se cortan todos, la sala espera 5 minutos.
- Si el servidor se reinicia (por ejemplo, al publicar), las salas abiertas se pierden: no se guardan en disco.

## Railway, antes de publicar las cuentas

1. Hecho: volumen `cuentas` montado en `/data`. Si al publicar la construcción queda trabada, relanzar la última que anduvo.
2. Dejarlo en una sola réplica: los volúmenes no admiten más.
3. Hecho: copias diarias y semanales.
4. Publicar la rama. En los registros aparece un enlace `/#alta=...`: con ese se crea el administrador, una sola vez.
5. Desde "Accesos a la beta" se crean las invitaciones.

## Falta decidir

- Cobro real: con qué medio, precios definitivos y las reglas de cada país sobre cofres pagos al azar.
- Quien juega contra bots informa su propio resultado, así que se puede falsear. Por eso ahí el premio es bajo y con tope diario. En una sala lo informa el anfitrión.
- Amigos agregados, avisos y partidas por puntaje.

## Pruebas

`node pruebas/sim.mjs`, `node pruebas/economia.mjs`, `node pruebas/servidor.mjs`.
