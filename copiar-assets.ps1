# Copia la música y las ilustraciones que están sueltas en M:\proyectos a las carpetas del juego.
# Los originales no se tocan. Se puede volver a correr cuando cambie algún archivo.
#
# Con -Ordenar, además mueve las imágenes originales que usa el juego a M:\proyectos\imagenes-usadas,
# para que no queden sueltas. El script las busca primero ahí y después sueltas.
param([switch]$Ordenar)
$origen = Split-Path $PSScriptRoot -Parent
$usadas = Join-Path $origen 'imagenes-usadas'
$pub = Join-Path $PSScriptRoot 'public'
# Dónde está hoy un original: en la carpeta de usadas o suelto.
function Buscar-Original($nombre) {
  $enUsadas = Join-Path $usadas (Split-Path $nombre -Leaf)
  if (Test-Path $enUsadas) { return $enUsadas }
  return (Join-Path $origen $nombre)
}

$copias = @(
  @('sonidopuerrto1.mp3', 'sonidos\puerto-1.mp3'),
  @('sonidopuerrto2.mp3', 'sonidos\puerto-2.mp3'),
  @('AMBMisc-Sound_of_desert_wind-Elevenlabs.mp3', 'sonidos\res-desierto.mp3'),
  @('thief.mp3', 'sonidos\res-ladron.mp3'),
  @('presentacionvicotriaDeegipto.jpeg', 'facciones\egipto.jpeg'),
  @('presentacionvicotriaDeroma.jpeg', 'facciones\roma.jpeg'),
  @('presentacionvicotriaDechina.jpeg', 'facciones\china.jpeg'),
  @('presentacionvicotriaDeMaya.jpeg', 'facciones\maya.jpeg'),
  @('presentacionvicotriaDeIndia.jpeg', 'facciones\india.jpeg'),
  @('forestsound.mp3', 'sonidos\res-madera.mp3'),
  @('arcillasonido.mp3', 'sonidos\res-arcilla.mp3'),
  @('trigosonido.mp3', 'sonidos\res-grano.mp3'),
  @('oveja.mp3', 'sonidos\res-carne.mp3'),
  @('piedrasonido.mp3', 'sonidos\res-piedra.mp3'),
  @('egiptovictoria.mp3', 'sonidos\victoria-egipto.mp3'),
  @('romavicotry.mp3', 'sonidos\victoria-roma.mp3'),
  @('chinavicorya.mp3', 'sonidos\victoria-china.mp3'),
  @('mayavictory.mp3', 'sonidos\victoria-maya.mp3'),
  @('indiavictory.mp3', 'sonidos\victoria-india.mp3'),
  @('efectos de sonido\cast-magic.mp3', 'sonidos\magia.mp3'),
  @('efectoLogro.mp3', 'sonidos\logro.mp3'),
  @('DSGNImpt-A_short,_heavy_impac-Elevenlabs.mp3', 'sonidos\impacto.mp3'),
  @('Cities_and_Conquests_2026-12-15T023829.mp3', 'musica\fondo.mp3'),
  @('caballerosintextoegipto.jpeg', 'cartas\caballero-egipto.jpeg'),
  @('caballerosintextoroma.jpeg', 'cartas\caballero-roma.jpeg'),
  @('caballerosintextochina.jpeg', 'cartas\caballero-china.jpeg'),
  @('caballerosintextomaya.jpeg', 'cartas\caballero-maya.jpeg'),
  @('caballerosintextoindia.jpeg', 'cartas\caballero-india.jpeg'),
  @('recursoSintextomadera.jpeg', 'recursos\madera.jpeg'),
  @('recursoSintextoarcilla.jpeg', 'recursos\arcilla.jpeg'),
  @('recursoSintextotrigo.jpeg', 'recursos\grano.jpeg'),
  @('recursoSintextooveja.jpeg', 'recursos\carne.jpeg'),
  @('recursoSintextopiedra.jpeg', 'recursos\piedra.jpeg'),
  @('rutacomercialsintextoegipto.jpeg', 'bonos\ruta-egipto.jpeg'),
  @('rutacomercialsintextoroma.jpeg', 'bonos\ruta-roma.jpeg'),
  @('rutacomercialsintextoChina.jpeg', 'bonos\ruta-china.jpeg'),
  @('mayorrutacomercialsintextomaya.jpeg', 'bonos\ruta-maya.jpeg'),
  @('mayorrutacomercialsintextoindia.jpeg', 'bonos\ruta-india.jpeg'),
  @('mayorpuertoegitpo.jpeg', 'bonos\puerto-egipto.jpeg'),
  @('mayorpuertoroma.jpeg', 'bonos\puerto-roma.jpeg'),
  @('mayorpuertochino.jpeg', 'bonos\puerto-china.jpeg'),
  @('mayorpuertomaya.jpeg', 'bonos\puerto-maya.jpeg'),
  @('mayorpuertoindia.jpeg', 'bonos\puerto-india.jpeg'),
  @('mayorejercitosintextoegipto.jpeg', 'bonos\ejercito-egipto.jpeg'),
  @('mayorejercitosintextoroma.jpeg', 'bonos\ejercito-roma.jpeg'),
  @('mayorejercitosintextochino.jpeg', 'bonos\ejercito-china.jpeg'),
  @('mayorejercitosintextomaya.jpeg', 'bonos\ejercito-maya.jpeg'),
  @('mayorejercitosintextoindio.jpeg', 'bonos\ejercito-india.jpeg'),
  @('monumentoSintextoegipto.jpeg', 'cartas\monumento-egipto.jpeg'),
  @('monumentoSintextoroma.jpeg', 'cartas\monumento-roma.jpeg'),
  @('monumentoSintextochino.jpeg', 'cartas\monumento-china.jpeg'),
  @('monumentoSintextomaya.jpeg', 'cartas\monumento-maya.jpeg'),
  @('monumentoSintextoindio.jpeg', 'cartas\monumento-india.jpeg'),
  # Cartas de evolución: Carreteras, Invento y Monopolio, una ilustración por civilización.
  @('caminoegipto.jpeg', 'cartas\carreteras-egipto.jpeg'),
  @('caminoroma.jpeg', 'cartas\carreteras-roma.jpeg'),
  @('caminochina.jpeg', 'cartas\carreteras-china.jpeg'),
  @('caminomaya.jpeg', 'cartas\carreteras-maya.jpeg'),
  @('caminoindia.jpeg', 'cartas\carreteras-india.jpeg'),
  @('inventoegipto.jpeg', 'cartas\invento-egipto.jpeg'),
  @('inventoroma.jpeg', 'cartas\invento-roma.jpeg'),
  @('inventochino.jpeg', 'cartas\invento-china.jpeg'),
  @('inventomaya.jpeg', 'cartas\invento-maya.jpeg'),
  @('inventoindio.jpeg', 'cartas\invento-india.jpeg'),
  @('monopolioegipto.jpeg', 'cartas\monopolio-egipto.jpeg'),
  @('monopolioroma.jpeg', 'cartas\monopolio-roma.jpeg'),
  @('monopoliochina.jpeg', 'cartas\monopolio-china.jpeg'),
  @('monopolioinca.jpeg', 'cartas\monopolio-maya.jpeg'),
  @('monopolioindia.jpeg', 'cartas\monopolio-india.jpeg')
)

# Iconos de materiales: los PNG originales miden 2048 px y pesan 4 a 6 MB.
# Se recortan al centro y se achican a 256 px (con ffmpeg) para usarlos como iconos.
$iconos = @(
  @('pngmadera.png', 'madera'), @('ladrillopng.png', 'arcilla'), @('trigopng.png', 'grano'),
  @('ovejapng.png', 'carne'), @('piedrapng.png', 'piedra')
)
$ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force (Join-Path $pub 'iconos') | Out-Null
foreach ($i in $iconos) {
  $de = Buscar-Original $i[0]
  $a = Join-Path $pub ("iconos\" + $i[1] + ".png")
  if (-not (Test-Path $de)) { Write-Host "Falta $de"; continue }
  if ($ffmpeg) {
    & $ffmpeg.Source -y -v error -i $de -vf "crop=1560:1560:244:244,scale=256:256:flags=lanczos" $a
    Write-Host "$($i[0]) -> public\iconos\$($i[1]).png (256 px)"
  } else {
    Copy-Item $de $a -Force
    Write-Host "$($i[0]) -> public\iconos\$($i[1]).png (sin achicar: no se encontro ffmpeg)"
  }
}

foreach ($c in $copias) {
  $de = Buscar-Original $c[0]
  $a = Join-Path $pub $c[1]
  if (-not (Test-Path $de)) { Write-Host "Falta $de"; continue }
  New-Item -ItemType Directory -Force (Split-Path $a -Parent) | Out-Null
  if ($ffmpeg -and $c[1].StartsWith('recursos\')) {
    # Las cartas de materiales sin texto traen un marco crema de borde irregular: se recorta y se achica.
    & $ffmpeg.Source -y -v error -i $de -vf "crop=iw*0.86:ih*0.88:iw*0.07:ih*0.06,scale=700:-2:flags=lanczos" -q:v 3 $a
    Write-Host "$($c[0]) -> public\$($c[1]) (sin marco)"
    continue
  }
  if ($ffmpeg -and $c[1].StartsWith('bonos\')) {
    # Las láminas de logros traen un marco blanco de esquinas redondeadas: se recorta y se achica.
    & $ffmpeg.Source -y -v error -i $de -vf "crop=iw-200:ih-200:100:100,scale=1280:-2:flags=lanczos" -q:v 3 $a
    Write-Host "$($c[0]) -> public\$($c[1]) (sin marco)"
    continue
  }
  if ($ffmpeg -and ($c[1].StartsWith('cartas\monumento-') -or $c[1].StartsWith('cartas\caballero-'))) {
    # Los monumentos sin texto traen un marco crema: se recorta y se achica.
    & $ffmpeg.Source -y -v error -i $de -vf "crop=iw-200:ih-200:100:100,scale=900:-2:flags=lanczos" -q:v 3 $a
    Write-Host "$($c[0]) -> public\$($c[1]) (sin marco)"
    continue
  }
  if ($ffmpeg -and $c[1] -match '^cartas\\(carreteras|invento|monopolio)-') {
    # Mismo marco crema que los monumentos. El recorte va en proporción porque no todas miden lo mismo.
    & $ffmpeg.Source -y -v error -i $de -vf "crop=iw*0.8843:ih*0.9132:iw*0.0579:ih*0.0434,scale=900:-2:flags=lanczos" -q:v 3 $a
    Write-Host "$($c[0]) -> public\$($c[1]) (sin marco)"
    continue
  }
  Copy-Item $de $a -Force
  Write-Host "$($c[0]) -> public\$($c[1])"
}

# Insignia de los puntos de victoria: se recorta al escudo y se achica.
$pv = Buscar-Original 'pvlogo.png'
if ($ffmpeg -and (Test-Path $pv)) {
  & $ffmpeg.Source -y -v error -i $pv -vf "crop=1640:1640:204:300,scale=256:256:flags=lanczos" (Join-Path $pub 'iconos\pv.png')
  Write-Host "pvlogo.png -> public\iconos\pv.png (256 px)"
}

# Con -Ordenar: las imágenes originales que usa el juego se mueven a imagenes-usadas (no se borra nada).
if ($Ordenar) {
  New-Item -ItemType Directory -Force $usadas | Out-Null
  $nombres = @($copias | ForEach-Object { $_[0] }) + @($iconos | ForEach-Object { $_[0] }) + @('pvlogo.png')
  $movidas = 0
  foreach ($n in $nombres) {
    if ($n -notmatch '\.(jpe?g|png|webp)$') { continue }
    $suelta = Join-Path $origen $n
    $destino = Join-Path $usadas (Split-Path $n -Leaf)
    if ((Test-Path $suelta) -and -not (Test-Path $destino)) { Move-Item $suelta $destino; $movidas++ }
  }
  Write-Host "Imagenes movidas a imagenes-usadas: $movidas"
}

# El sonido de la arcilla viene grabado muy bajo (unos 18 dB menos que el del bosque) y dura 30 s.
# Se recorta a los primeros 6 segundos y se lleva a un volumen parejo con los demás.
$arcilla = Join-Path $origen 'arcillasonido.mp3'
if ($ffmpeg -and (Test-Path $arcilla)) {
  & $ffmpeg.Source -y -v error -i $arcilla -t 6 -af "loudnorm=I=-11:TP=-1:LRA=7" -ar 44100 (Join-Path $pub 'sonidos\res-arcilla.mp3')
  Write-Host "arcillasonido.mp3 -> public\sonidos\res-arcilla.mp3 (amplificado)"
}
