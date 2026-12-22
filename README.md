# Ruleta Ganadora

Página para celular: el cliente entra con Google, registra sus datos, gira la ruleta y ve su premio.
Este repositorio contiene **solo el front**. El Apps Script y las claves no se suben aquí.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura de las pantallas |
| `css/` | Un estilo por pantalla (`base`, `inicio`, `formulario`, `ruleta`, `premio`) |
| `js/config.js` | ID de cliente de Google, dirección del Apps Script y enlace de privacidad |
| `js/sesion.js` | Botón de Google |
| `js/formulario.js` | Validación de nombre, celular, comprobante y sucursal |
| `js/ruleta.js` | Dibujo de las aspas y giro |
| `js/premio.js` | Ventana de felicitaciones |
| `js/api.js` | Comunicación con el Apps Script |
| `js/demo.js` | Datos de prueba mientras `urlAppsScript` está vacío |
| `js/app.js` | Orden de las pantallas |

## Lo que espera del Apps Script

Peticiones `POST` con JSON en texto plano. Todas llevan `accion` y `credencial` (el token de Google, que el servidor debe verificar).
Toda respuesta lleva `ok: true`, o bien `ok: false` y `error` con el mensaje para el cliente.

| `accion` | Envía | Recibe |
|---|---|---|
| `iniciar` | | `estado`, `correo`. Si es `nuevo`: `sucursales`. Si es `registrado`: `premios`, `nombre`, `sucursal`, `factura`. Si es `jugado`: `premio`, `nombre`, `sucursal`, `factura` |
| `registrar` | `nombre`, `celular`, `tipo`, `correlativo`, `sucursal` | `premios`: `[{ id, nombre }]` con stock en esa sucursal |
| `girar` | | `premio`: `{ id, nombre }` |

El servidor elige el premio y descuenta el stock. Si el mismo cliente repite `girar`, debe devolver el mismo premio sin descontar otra vez.

La letra se lee bien con hasta 12 premios por sucursal.
