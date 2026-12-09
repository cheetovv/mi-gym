# Mi Gym

App web para el celular para llevar el registro del gym:

- **Hoy**: elige la rutina del día y marca cada serie con peso y repeticiones (botones − / + grandes). Precarga lo que hiciste la última vez.
- **Racha**: mapa de días estilo GitHub, días seguidos, mejor racha y meta semanal. Los días de descanso marcados no rompen la racha.
- **Rutinas**: crea rutinas con días asignados, ejercicios, series, reps y peso inicial (incluye plantilla Push / Pull / Pierna).
- **Progreso**: récord y gráfica de cada ejercicio.
- Temporizador de descanso entre series, notas del día, respaldo y restauración de datos.

Es HTML, CSS y JavaScript sin dependencias ni paso de compilación. Funciona sin internet y se puede instalar en la pantalla de inicio (PWA).

## Estructura

```
index.html            Página principal
styles.css            Estilos (tema claro y oscuro automático)
app.js                Toda la lógica de la app
sw.js                 Service worker (uso sin conexión)
manifest.webmanifest  Datos para instalarla como app
icons/                Iconos de la app
.nojekyll             Le dice a GitHub Pages que sirva los archivos tal cual
```

## Probar en tu computadora

Desde esta carpeta:

```powershell
python -m http.server 8000
```

y abre http://localhost:8000

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `mi-gym`).
2. Sube esta carpeta:

   ```powershell
   git remote add origin https://github.com/TU_USUARIO/mi-gym.git
   git push -u origin main
   ```

3. En el repositorio ve a **Settings › Pages**, en **Source** elige **Deploy from a branch**, rama `main`, carpeta `/ (root)` y guarda.
4. En uno o dos minutos la app queda en `https://TU_USUARIO.github.io/mi-gym/`.

## Instalar en el celular

Abre el enlace de GitHub Pages en el celular:

- **Android (Chrome)**: menú ⋮ › *Agregar a la pantalla principal* / *Instalar app*.
- **iPhone (Safari)**: botón Compartir › *Agregar a inicio*.

## Tus datos

Los datos se guardan **solo en el navegador del celular** (localStorage); no hay servidor.

- Si borras los datos del navegador o cambias de teléfono, se pierden: usa **Racha › Ajustes › Descargar** para bajar un respaldo `.json` y **Restaurar** para cargarlo.
- En iPhone, usa la app instalada en la pantalla de inicio y ábrela seguido; Safari puede borrar datos de sitios que no se visitan en semanas.

## Actualizar la app

Después de cambiar archivos, sube el número de `VERSION` en `sw.js` (por ejemplo `mi-gym-v2`) antes de hacer push, para que los teléfonos tomen la versión nueva.
