# dony Tools para Adobe After Effects

![dony Tools Preview](preview.png)

## Descripción

dony Tools es un completo kit de herramientas diseñado para Adobe After Effects, que proporciona un conjunto de utilidades para mejorar tu flujo de trabajo y aumentar la productividad. Esta extensión incluye módulos para la automatización de Twixtor Pro, la gestión de puntos de anclaje, la optimización de la configuración de renderizado y la configuración eficiente de proyectos. Tanto si eres un principiante como un usuario avanzado, dony Tools ofrece una gama de funciones para agilizar tu experiencia en After Effects.

## Versión Actual

**v4.1.1** - Las fuentes cargan con la instalación para todos los usuarios

Para un historial detallado de todos los cambios, consulta el [Registro de Cambios](CHANGELOG_es.md).

## Instalación

### Para usuarios: instalación rápida (recomendada)
Cada [release](https://github.com/dony-aep/dony-tools-extension/releases/latest) incluye un `.zxp` firmado. No necesita modo debug ni claves de registro.

1. Descarga e instala el [ZXP/UXP Installer de aescripts + aeplugins](https://aescripts.com/learn/zxp-installer/), gratuito, para Windows y macOS.
2. Descarga `dony-tools-vX.Y.Z.zxp` de la última release.
3. Cierra After Effects y abre el `.zxp` en el instalador: arrástralo a la ventana o usa **File > Open**.
4. Abre After Effects y ve a **Ventana > Extensiones > dony Tools**.

> Si el instalador dice que no encontró ninguna aplicación compatible y marca After Effects con «Action required», es porque el instalador de Adobe necesita la app de escritorio de Creative Cloud abierta y con la sesión iniciada. Puedes instalar sin ella: pulsa **Install Anyway**. Si eso falla, abre los ajustes del instalador (icono del engranaje), activa **Install for current user only** e instala de nuevo.

### Para usuarios: instalación manual (zip)
1. Localiza la carpeta de extensiones CEP de After Effects:
   - **Windows:** `%APPDATA%\Adobe\CEP\extensions` (o, para todo el sistema: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions`)
   - **macOS:** `~/Library/Application Support/Adobe/CEP/extensions` (o, para todo el sistema: `/Library/Application Support/Adobe/CEP/extensions`)
2. Descomprime el zip de la release y copia en ese directorio la carpeta `com.donyaep.DonyTools` que viene dentro.
3. Inicia After Effects y abre la extensión desde **Ventana > Extensiones > dony Tools**.

> Instala en una sola carpeta, no en las dos. After Effects carga todas las carpetas de extensiones que encuentra, y dos copias de la misma extensión comparten un único espacio global de ExtendScript, lo que produce errores que aparecen y desaparecen.

> Las builds sin firmar requieren activar el modo debug de CEP una vez. En Windows, haz doble clic en `Add Keys.reg`, que viene en el zip de la release, o ejecuta:
> ```
> reg add "HKCU\Software\Adobe\CSXS.11" /v PlayerDebugMode /t REG_SZ /d 1 /f
> ```
> En macOS, desde Terminal:
> ```
> defaults write com.adobe.CSXS.11 PlayerDebugMode 1 && killall cfprefsd
> ```

### Para desarrolladores (compilar desde el código fuente)
Requiere **Node.js 20.19+ o 22.12+** (requisito de Vite).

```bash
npm install        # instalar dependencias
npm run dev        # servidor de desarrollo de Vite (vista previa en navegador)
npm test           # ejecutar la suite de tests
npm run build      # chequeo de tipos + build de producción a dist/
npm run deploy     # build + copia a %APPDATA%\Adobe\CEP\extensions (instalación local)
npm run package    # build + zip de dist/ en releases/ para distribución
npm run sign       # build + .zxp firmado en releases/ (requiere ZXPSignCmd y un certificado)
```

## Características Principales

### El panel

-   Las cuatro herramientas están en un dock en la parte inferior del panel. La herramienta abierta muestra su nombre; pasa el puntero o el foco por las demás para ver el suyo y su atajo. Desde 480 px de ancho, todas muestran su nombre.
-   Las teclas **1** a **4** cambian de herramienta con el foco en el panel.
-   El encabezado dice sobre qué actuará la herramienta: la capa seleccionada y su duración, cuántas capas hay seleccionadas o la comp activa.
-   Cada herramienta mantiene su botón principal abajo, a la vista mientras el resto se desplaza. Cuando el botón no se puede usar, la línea de debajo dice por qué.
-   Los campos numéricos cambian arrastrando su etiqueta, como el texto activo de la línea de tiempo. Las flechas los suben o bajan de 1 en 1, o de 10 en 10 con Mayús.
-   El botón **i** al final del dock muestra la versión y siempre indica el estado de la actualización: comprobando, al día con la hora de la comprobación, una versión nueva junto a la tuya o un fallo al comprobar. Permite volver a mirar o descargar la actualización, y abrir el sitio web y la documentación.

### Twixtor

-   Precompone la capa seleccionada y le aplica Twixtor Pro con tu velocidad, los fps del material y los ajustes de calidad.
-   Un clic pone la velocidad en 10, 25, 50 o 75 %, y el panel muestra cuánto dura el clip entero a esa velocidad. La capa conserva su duración.
-   Copia en **Source rate** los fps de la propia capa con un clic.
-   Los cuatro controles de Quality están siempre a la vista debajo de Timing, con valores breves en los campos y nombres completos en los menús.
-   Con varias capas seleccionadas, se aplica a las que tienen fotogramas, cada una en su propia precomp, o solo a la primera seleccionada si lo desactivas. Avisa y omite las capas referenciadas directamente por expresiones `thisComp.layer(...)` en la misma composición.
-   Avisa arriba cuando falta Twixtor Pro o es anterior a la versión 5.

### Anchor Point

-   Muestra los límites de la selección en una caja fija de 16:9 con los nueve tiradores que After Effects muestra en el visor, para mantener el alto de la sección al cambiar la selección. Haz clic en un tirador para llevar ahí el punto de anclaje, o usa las flechas y Enter.
-   Con varias capas, los tiradores usan los límites que las abarcan a todas.
-   El offset X e Y se suma al punto elegido. X positiva mueve a la derecha y Y positiva mueve hacia arriba.
-   **Center anchor** devuelve el punto de anclaje al centro de cada capa sin moverla en pantalla.

### Render

-   Elige un módulo de salida de tus plantillas, con búsqueda. El panel recuerda el último que elegiste.
-   **Queue** añade la comp activa a la cola de render con ese módulo y pregunta dónde guardar el archivo. Puede empezar a renderizar en el acto.
-   Vuelve a leer la lista de módulos desde After Effects y avisa si hubo cambios o si ya estaba al día, o abre el archivo donde se guarda.

### Setup

-   **Quick setup:** elige 16:9 (1920×1080), 1:1 (1080×1080) o 4:3 (1440×1080). El panel muestra lo que va a crear, cinco carpetas (Comps, Main Comps, Materials, Clips, Episodes) y tres comps de 1 minuto a 30 fps, y el botón de abajo lo crea. Las carpetas que ya existen se reutilizan.
-   **Custom setup** se abre dentro del panel:
    -   Ancho y alto, con un botón que los intercambia y una lista de resoluciones habituales.
    -   Los fps, y la duración en formato `h:mm:ss`.
    -   Las comps, cada una con su nombre y su carpeta. Un contador las añade o las quita.
    -   Las carpetas del proyecto, que puedes renombrar, añadir o quitar.
    -   Presets guardados: elegir uno lo carga, la papelera lo borra y el botón de guardar junto a **Create setup** guarda los ajustes actuales con un nombre. Un enlace abre el archivo de presets.

## Uso

1. Abre Adobe After Effects y ve a **Window > Extensions > dony Tools**.
2. Elige una herramienta en el dock de abajo, o pulsa de 1 a 4.
3. Selecciona las capas o abre la comp sobre la que debe actuar la herramienta. El encabezado confirma lo que encontró.
4. Ajusta los valores y pulsa el botón principal de la herramienta, abajo. Si está desactivado, la línea de debajo dice qué falta.
5. El menú flotante del panel (las tres rayas arriba a la derecha) recarga la extensión o abre la documentación.

## Notas

- La extensión guarda automáticamente la configuración del módulo de salida y los ajustes preestablecidos personalizados en archivos JSON en la carpeta de documentos de usuario en `Adobe/dony Tools Data`.
- El diseño responsivo asegura que la extensión funcione bien en diferentes tamaños de panel y resoluciones de pantalla.
- Todos los menús desplegables (presets, resoluciones, valores de FPS y módulos de salida) incluyen funcionalidad de búsqueda para un acceso rápido.

## Compatibilidad

Esta extensión requiere **Adobe After Effects 2022 (versión 22.0) o posterior**, hasta After Effects 2026. Corre sobre CEP (Common Extensibility Platform) 11 / Chromium 88.

> **Si vienes de la 3.x:** la versión 4.0.0 subió el mínimo desde After Effects CC 2018 y cambió el bundle id de la extensión a `com.donyaep.DonyTools`. Elimina la carpeta antigua `com.dony.tools` de tu directorio de extensiones CEP y reinicia After Effects una vez, o verás dos paneles de dony Tools.

> **Nota:** Adobe está migrando gradualmente de CEP a UXP. CEP sigue siendo completamente compatible con After Effects 2026, pero podría ser retirado en versiones futuras.

## Soporte

Si necesitas ayuda o quieres hacer algún comentario, puedes contactarme aquí:

[https://donyaep.vercel.app/](https://donyaep.vercel.app/)

¡Disfruta usando dony Tools y mejora tu flujo de trabajo en After Effects! :>
