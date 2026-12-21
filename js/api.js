// Módulo Api: única puerta de salida hacia el Apps Script.
// Se envía text/plain para evitar la consulta previa CORS que Apps Script no responde.
window.Api = (() => {
  const SIN_CONEXION = "No pudimos conectarnos. Revisa tu internet y vuelve a intentar.";
  const enPrueba = () => !window.CONFIG.urlAppsScript;
  let credencial = ""; // Token de Google: vive solo en memoria mientras la página está abierta.

  async function pedir(accion, datos = {}) {
    if (enPrueba()) return window.Demo.responder(accion);

    const corte = new AbortController();
    const reloj = setTimeout(() => corte.abort(), 30000);
    let respuesta;
    try {
      const r = await fetch(window.CONFIG.urlAppsScript, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ accion, credencial, ...datos }),
        signal: corte.signal
      });
      respuesta = await r.json();
    } catch {
      throw new Error(SIN_CONEXION);
    } finally {
      clearTimeout(reloj);
    }
    if (!respuesta.ok) throw new Error(respuesta.error || "Algo falló. Vuelve a intentar.");
    return respuesta;
  }

  return {
    enPrueba,
    iniciar(token) { credencial = token; return pedir("iniciar"); },
    registrar: (datos) => pedir("registrar", datos),
    girar: () => pedir("girar")
  };
})();
