// Módulo Premio: ventana de resultado (ganó, sigue intentando, o código para el asesor).
window.Premio = (() => {
  const $ = (id) => document.getElementById(id);
  const COLORES = ["#ffb700", "#00bdf5", "#00619f"];
  const URL_QR = "https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=";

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

  // Dirección de la página del asesor, con el código del giro. No lleva datos personales.
  function enlaceAsesor(token) {
    return new URL(`asesor/?t=${encodeURIComponent(token)}`, location.href).href;
  }

  function mostrar({ titulo, texto, premio, detalle, token, vence, bloque, espera, confeti = false, cerrar = true }) {
    $("premio-titulo").textContent = titulo;
    $("premio-texto").textContent = texto || "";
    $("premio-nombre").textContent = premio || "";
    $("premio-nombre").hidden = !premio;
    $("premio-detalle").textContent = detalle || "";
    $("premio-espera").textContent = espera || "";
    $("premio-espera").hidden = !espera;
    const conQR = Boolean(token) && bloque !== false;
    $("bloque-asesor").hidden = !conQR;
    if (conQR) {
      $("qr").src = URL_QR + encodeURIComponent(enlaceAsesor(token));
      $("qr-vence").textContent = vence ? `Recógelo hasta el ${vence}.` : "Tienes 48 horas para recogerlo.";
    }
    $("cerrar-premio").hidden = !cerrar;
    if (confeti) lanzarConfeti();
    $("premio").showModal();
  }

  $("cerrar-premio").addEventListener("click", () => $("premio").close());

  return {
    // Ganó: el premio y el código para el asesor.
    ganado({ premio, nombre, sucursal, factura, token, vence }) {
      const primero = (nombre || "").split(" ")[0];
      mostrar({
        titulo: primero ? `¡Felicitaciones, ${primero}!` : "¡Felicitaciones!",
        texto: "Te ganaste",
        premio: premio.nombre,
        detalle: [sucursal, factura && `Comprobante ${factura}`].filter(Boolean).join("\n"),
        token,
        vence,
        confeti: true
      });
    },
    // Ya ganó antes: muestra el estado de su premio.
    jugado({ premio, sucursal, factura, token, vence, entrega }) {
      const textos = {
        PENDIENTE: ["Tu premio está listo", "Acércate a la tienda y muestra este código."],
        VALIDADO: ["Premio entregado", "Tu premio ya fue entregado en tienda."],
        RECHAZADO: ["Premio no entregado", "Comunícate con la tienda para más información."]
      };
      const [titulo, texto] = textos[entrega] || ["Ya participaste", "Tu premio ya fue registrado."];
      mostrar({
        titulo,
        texto,
        premio: premio.nombre,
        detalle: [sucursal, factura && `Comprobante ${factura}`].filter(Boolean).join("\n"),
        token: entrega === "PENDIENTE" ? token : "",
        vence,
        bloque: entrega === "PENDIENTE"
      });
    },
    // Perdió: sigue intentando, y vuelve a girar a partir de la hora indicada.
    perdio({ hasta }) {
      mostrar({
        titulo: "Sigue intentando",
        texto: "Esta vez no hubo premio.",
        espera: `Podrás volver a girar a partir de las ${hasta}.`,
        cerrar: true
      });
      $("cerrar-premio").textContent = "SIGUE INTENTANDO";
    },
    // Espera: el cliente vuelve antes de la hora.
    espera({ hasta }) {
      mostrar({
        titulo: "Vuelve más tarde",
        texto: "Todavía no puedes girar.",
        espera: `Podrás volver a girar a partir de las ${hasta}.`
      });
      $("cerrar-premio").textContent = "Listo";
      $("cerrar-premio").disabled = false;
    }
  };
})();
