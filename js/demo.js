// Módulo Demo: respuestas de ejemplo para probar la página sin Apps Script.
// Solo se usa cuando CONFIG.urlAppsScript está vacío. No envía ni guarda datos.
window.Demo = (() => {
  const premios = Array.from({ length: 8 }, (_, i) => ({ id: `P${i + 1}`, nombre: `Premio ${i + 1}` }));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  const acciones = {
    iniciar: () => ({ estado: "nuevo", correo: "", sucursales: ["Sucursal de prueba 1", "Sucursal de prueba 2"] }),
    registrar: () => ({ premios }),
    girar: () => ({ premio: premios[Math.floor(Math.random() * premios.length)] })
  };

  return {
    async responder(accion) {
      await espera(900);
      return acciones[accion]();
    }
  };
})();
