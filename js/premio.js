// Módulo Premio: ventana de felicitaciones con confeti.
window.Premio = (() => {
  const $ = (id) => document.getElementById(id);
  const COLORES = ["#ffb700", "#00bdf5", "#00619f"];

  function lanzarConfeti() {
    $("confeti").replaceChildren(...Array.from({ length: 36 }, (_, i) => {
      const papel = document.createElement("i");
      papel.style.left = `${Math.random() * 100}%`;
      papel.style.background = COLORES[i % COLORES.length];
      papel.style.animationDelay = `${Math.random() * 0.9}s`;
      papel.style.setProperty("--giro", `${Math.random() * 1080 - 540}deg`);
      return papel;
    }));
  }

  $("cerrar-premio").addEventListener("click", () => $("premio").close());

  return {
    // yaJugo: el cliente vuelve a entrar después de haber girado.
    mostrar({ premio, nombre, sucursal, factura, yaJugo = false }) {
      const primero = (nombre || "").split(" ")[0];
      $("premio-titulo").textContent = yaJugo ? "Ya participaste" : primero ? `¡Felicitaciones, ${primero}!` : "¡Felicitaciones!";
      $("premio-texto").textContent = yaJugo ? "Tu premio fue" : "Ganaste";
      $("premio-nombre").textContent = premio.nombre;
      $("premio-detalle").textContent = [sucursal, factura && `Factura ${factura}`].filter(Boolean).join("\n");
      if (!yaJugo) lanzarConfeti();
      $("premio").showModal();
    }
  };
})();
