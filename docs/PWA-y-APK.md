# De página web a app de celular: PWA y después APK

Ruta para que una página nuestra se instale en el celular. Se prueba primero con la Ruleta Ganadora, que ya está en GitHub Pages, y luego se repite con la app de fuerza de ventas.

1. **PWA**: la misma página, instalable desde el navegador. No pasa por ninguna tienda.
2. **APK**: un paquete Android que abre esa misma PWA a pantalla completa (TWA, *Trusted Web Activity*). No se reescribe la app: al actualizar la página, se actualiza el contenido del APK.

Este documento es solo la guía. Nada de lo que sigue está instalado todavía. Requisitos externos revisados el 24-dic-2026.

## Estado actual de la ruleta

| Requisito | Estado |
|---|---|
| HTTPS | Listo, lo da GitHub Pages |
| Diseño para celular y `theme-color` | Listo |
| Ícono 192 × 192 | Listo: `img/icono-192.png` |
| Ícono para iPhone (180 × 180) | Listo: `img/apple-touch-icon.png` |
| `manifest.json` | **Falta** |
| `sw.js` (service worker) | **Falta** |
| Ícono 512 × 512 | **Falta** |
| Ícono 512 × 512 adaptable (*maskable*) | **Falta**, recomendado |
| Enlace al manifest y registro del service worker en `index.html` | **Falta** |

## Parte 1. PWA

### Archivos por agregar

```
manifest.json
sw.js
js/pwa.js
img/icono-512.png
img/icono-512-maskable.png
```

`manifest.json` y `sw.js` van en la raíz del proyecto, porque un service worker solo controla la carpeta donde está y sus subcarpetas.

### Paso 1. Íconos

- `icono-512.png`: exportarlo del arte original. No agrandar el de 192, se ve borroso.
- `icono-512-maskable.png`: el mismo dibujo con fondo de color completo y lo importante dentro del círculo central (80 % del ancho), porque Android recorta los bordes.

### Paso 2. `manifest.json`

```json
{
  "name": "Ruleta Ganadora | Mavegsa",
  "short_name": "Ruleta",
  "description": "Registra tu compra, gira la ruleta y gana un premio.",
  "lang": "es",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#00619f",
  "icons": [
    { "src": "img/icono-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "img/icono-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "img/icono-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

Las rutas son relativas a propósito: la página vive en una subcarpeta (`/Ruleta-Ganadora/`, con esas mayúsculas) y una ruta como `/img/...` fallaría. No cambiar `start_url` después de publicar, porque identifica a la app instalada.

### Paso 3. `sw.js`

Pide siempre la versión nueva a internet y usa la copia guardada solo si no hay conexión.

```js
// Service worker: red primero, copia guardada si no hay conexión.
const PREFIJO = "ruleta-";
const CACHE = PREFIJO + "v1"; // Subir el número al cambiar la lista ARCHIVOS.
const ARCHIVOS = ["./", "css/base.css", "css/inicio.css", "js/config.js", "js/app.js", "img/icono-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // Borra solo las copias viejas de esta app: otras apps comparten el dominio.
  e.waitUntil(
    caches.keys()
      .then((n) => Promise.all(n.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  // Google y Apps Script no se tocan: datos, premios y sesión van siempre en vivo.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(request);
      if (r.ok) e.waitUntil(cache.put(request, r.clone()));
      return r;
    } catch {
      return (await cache.match(request)) || Response.error();
    }
  })());
});
```

Sin internet la app abre, pero no permite entrar ni girar. Es lo correcto: el premio y el stock los decide el servidor.

### Paso 4. `js/pwa.js`

```js
// Registra el service worker. Si falla, la página sigue funcionando igual.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("PWA no disponible:", e));
}
```

### Paso 5. `index.html`

En `<head>`:

```html
<link rel="manifest" href="manifest.json">
```

Antes de `</body>`, después de los demás scripts:

```html
<script src="js/pwa.js"></script>
```

### Paso 6. Publicar y comprobar

- [ ] En Chrome de PC: F12 > **Application** > **Manifest**, sin errores y con los íconos visibles.
- [ ] En **Service workers**: `sw.js` activo.
- [ ] En Android: Chrome > menú ⋮ > **Instalar app**. Abre sin barra de direcciones.
- [ ] En iPhone: Safari > Compartir > **Agregar a inicio**.
- [ ] **Entrar con Google desde la app ya instalada**, en Android y en iPhone. Es lo que más conviene probar, porque el inicio de sesión abre una ventana aparte.
- [ ] En modo avión: la página abre y muestra el mensaje de falta de conexión.
- [ ] Publicar un cambio pequeño y confirmar que aparece al volver a abrir la app.

Chrome permite instalar desde el menú solo con el manifest. El service worker sigue haciendo falta para el aviso automático de instalación y para abrir sin conexión.

## Parte 2. APK con TWA

Empezar solo cuando la Parte 1 esté publicada y comprobada: el APK se genera leyendo el `manifest.json` en línea.

### Requisitos

| Requisito | Detalle |
|---|---|
| PWA publicada | Parte 1 completa |
| Cuenta de desarrollador | Depende de cómo se reparta. Ver el cuadro siguiente |
| Nombre de paquete | Por ejemplo `pe.mavegsa.ventas`. **No se puede cambiar** después de publicar |
| Keystore (llave de firma) | La crea Bubblewrap. Hay que respaldarla |
| `assetlinks.json` | En la raíz del dominio. Demuestra que la página y el APK son del mismo dueño |
| PC con Node.js 18 o superior y JDK 17 | Solo para Bubblewrap, que ofrece descargar el JDK y el SDK de Android |
| Política de privacidad | Google Play la pide. En la ruleta `urlPrivacidad` está vacío |

### Cómo repartirlo

| Camino | Cuenta y costo | A tener en cuenta |
|---|---|---|
| PWA, sin APK | Ninguna | Suficiente para empezar |
| APK por enlace o WhatsApp | Consola de desarrollador de Android: US$ 25, o distribución limitada gratis hasta 50 celulares | Android está exigiendo que el desarrollador esté verificado, incluso fuera de Google Play. Empezó en Brasil, Indonesia, Singapur y Tailandia el 30-sep-2026 y se extiende al resto desde 2027 |
| Google Play | Play Console: US$ 25, pago único | Una cuenta de empresa pide número D-U-N-S (gratis, hasta 28 días). Una cuenta personal nueva exige una prueba cerrada con 12 personas durante 14 días seguidos |

Recomendación: si se decide tener APK, crear la cuenta como **empresa** y pedir el D-U-N-S con anticipación. Es el trámite más lento.

### Opción A. Bubblewrap (línea de comandos)

```bash
npm i -g @bubblewrap/cli
bubblewrap doctor
mkdir app-android && cd app-android
bubblewrap init --manifest=https://mavegsa-boop.github.io/Ruleta-Ganadora/manifest.json
bubblewrap build
```

`init` pregunta el nombre de paquete y crea la keystore. `build` entrega:

- `app-release-signed.apk`: para instalar directo en un celular.
- `app-release-bundle.aab`: para subir a Google Play.

Para una versión nueva del APK: `bubblewrap update` y otra vez `bubblewrap build`. Solo hace falta si cambian el nombre, los íconos o la configuración, no por cambios en la página.

Desde el 31-ago-2026 Google Play exige apuntar a Android 16 (API 36). Bubblewrap 1.28.1 ya lo hace; con una versión anterior, actualizar primero.

### Opción B. PWABuilder (sin instalar nada)

1. Entrar a <https://www.pwabuilder.com> y pegar la dirección de la página.
2. Elegir el paquete de Android y completar el nombre de paquete.
3. Descargar el paquete y guardar la llave de firma que venga incluida.

Es más rápido para una primera prueba. Bubblewrap conviene para mantener la app en el tiempo.

### Keystore: cuidado

- **Nunca subirla a git.** Este repositorio es público.
- Guardar el archivo y sus contraseñas en dos lugares seguros de la empresa.
- Si se pierde, no se pueden publicar actualizaciones con la misma firma. En Google Play se puede pedir un cambio de la llave de subida; en un APK repartido por enlace, hay que desinstalar e instalar de nuevo.

Si el proyecto Android llega a guardarse en un repositorio, su `.gitignore` debe incluir:

```
*.keystore
*.jks
*.apk
*.aab
```

### `assetlinks.json`

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "pe.mavegsa.ventas",
      "sha256_cert_fingerprints": ["HUELLA_SHA256_DE_LA_LLAVE"]
    }
  }
]
```

La huella se obtiene con:

```bash
keytool -list -v -keystore android.keystore
```

Si se publica en Google Play, agregar también la huella de **firma de apps** que muestra Play Console, porque Google vuelve a firmar el paquete. Se pueden poner las dos en la lista.

**Dónde va.** Android lo busca solo en la raíz del dominio:

```
https://mavegsa-boop.github.io/.well-known/assetlinks.json
```

Ponerlo en este repositorio no sirve, porque quedaría en `/Ruleta-Ganadora/.well-known/`. Hay dos salidas:

1. Crear un repositorio llamado `mavegsa-boop.github.io` con `.well-known/assetlinks.json` y un archivo vacío `.nojekyll`, para que GitHub Pages publique la carpeta que empieza con punto.
2. Usar un dominio propio, por ejemplo `ventas.` seguido del dominio de la empresa. Es lo mejor para la app definitiva: la dirección no depende de GitHub.

Definir el dominio **antes** de generar el APK, porque queda grabado dentro. Si el archivo falta o la huella no coincide, la app abre igual pero muestra la barra de direcciones.

### Comprobar el APK

- [ ] El archivo `assetlinks.json` abre en el navegador desde la raíz del dominio.
- [ ] El APK se instala y abre **sin** barra de direcciones.
- [ ] Se puede entrar con Google.
- [ ] Un cambio en la página aparece en la app sin reinstalar.

## Para la app de fuerza de ventas

- **La página debe estar en GitHub Pages u otro alojamiento propio.** Una página servida por Apps Script (`script.google.com`) se muestra dentro de un marco de Google y no puede ser PWA. Apps Script queda como servidor de datos, igual que en la ruleta.
- **Nada confidencial en el repositorio.** Metas, comisiones y ventas llegan del servidor después de validar al usuario, nunca en archivos de la página.
- **No guardar esos datos en el service worker.** El `sw.js` de arriba ya los deja fuera.
- **Sesión.** La ruleta guarda el acceso solo en memoria y pide entrar cada vez que se abre. Para uso diario de los asesores hay que decidir cuánto dura la sesión.
- **Prefijo propio de caché** (por ejemplo `ventas-`) si comparte dominio con la ruleta.

## Orden de trabajo

1. Hacer la PWA de la ruleta y probarla en Android y iPhone.
2. Definir el dominio y el nombre de paquete de la app de ventas.
3. Construir la app de ventas con esta base desde el inicio.
4. Los asesores la usan como PWA.
5. Si hace falta APK: cuenta de empresa, Bubblewrap, `assetlinks.json` y reparto.

## Fuentes

- [Requisitos de instalación de una PWA](https://web.dev/articles/install-criteria) y [cambios de Chrome sobre el service worker](https://developer.chrome.com/blog/update-install-criteria)
- [Guía rápida de TWA](https://developer.chrome.com/docs/android/trusted-web-activity/quick-start) y [Bubblewrap](https://www.npmjs.com/package/@bubblewrap/cli)
- [Verificación de desarrolladores de Android](https://developer.android.com/developer-verification/guides) y [tipos de cuenta](https://support.google.com/android-developer-console/answer/16561738)
- [Nivel de API exigido por Google Play](https://developer.android.com/google/play/requirements/target-sdk) y [prueba cerrada de 12 personas](https://support.google.com/googleplay/android-developer/answer/14151465)
