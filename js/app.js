// Orden de la página: inicio de sesión, datos, ruleta y premio.
(() => {
  const $ = (id) => document.getElementById(id);
  const pantallas = ["inicio", "datos", "ruleta"];
  let cliente = {};
  let ganado = null;

  function ir(nombre) {
    pantallas.forEach((p) => { $(`pantalla-${p}`).hidden = p !== nombre; });
    window.scrollTo(0, 0);
    $(`pantalla-${nombre}`).querySelector("h1").focus({ preventScroll: true });
  }

  function abrirRuleta(premios) {
    Ruleta.ponerPremios(premios);
    ir("ruleta");
  }

  // Bloquea el botón y muestra el error del servidor si lo hay.
  async function conBoton(boton, textoEspera, cajaError, tarea) {
    const texto = boton.textContent;
    boton.disabled = true;
    boton.textContent = textoEspera;
    cajaError.textContent = "";
    try {
      await tarea();
    } catch (e) {
      cajaError.textContent = e.message;
      boton.textContent = texto;
    } finally {
      boton.disabled = false;
    }
  }

  let entrando = false;
  async function entrar(token) {
    if (entrando) return;
    entrando = true;
    const acceso = $("pantalla-inicio");
    acceso.setAttribute("aria-busy", "true");
    $("error-inicio").textContent = "";
    try {
      const r = await Api.iniciar(token);
      cliente = { nombre: r.nombre, sucursal: r.sucursal, factura: r.factura };
      if (r.estado === "jugado") {
        Premio.mostrar({ ...cliente, premio: r.premio, yaJugo: true });
      } else if (r.estado === "registrado") {
        abrirRuleta(r.premios);
      } else {
        $("correo-cliente").textContent = r.correo || "";
        Formulario.ponerSucursales(r.sucursales);
        ir("datos");
      }
    } catch (e) {
      $("error-inicio").textContent = e.message;
    } finally {
      entrando = false;
      acceso.removeAttribute("aria-busy");
    }
  }

  Formulario.preparar((datos) =>
    conBoton($("enviar-datos"), "Validando…", $("error-datos"), async () => {
      const r = await Api.registrar(datos);
      cliente = datos;
      abrirRuleta(r.premios);
    })
  );

  async function girar() {
    Ruleta.empezar();
    let r;
    try {
      r = await Api.girar();
    } catch (e) {
      Ruleta.cancelar();
      throw e;
    }
    await Ruleta.detenerEn(r.premio);
    ganado = r.premio;
    $("titulo-ruleta").textContent = "¡Ganaste!";
    $("girar").textContent = "Ver mi premio";
    Premio.mostrar({ ...cliente, premio: ganado });
  }

  // Después de girar, el mismo botón solo vuelve a abrir el premio.
  $("girar").addEventListener("click", () => {
    if (ganado) Premio.mostrar({ ...cliente, premio: ganado });
    else conBoton($("girar"), "Girando…", $("error-ruleta"), girar);
  });

  if (Api.enPrueba()) {
    $("aviso-prueba").hidden = false;
    $("entrar-prueba").hidden = false;
    $("entrar-prueba").addEventListener("click", () => entrar(""));
  }
  if (CONFIG.urlPrivacidad) {
    $("enlace-privacidad").href = CONFIG.urlPrivacidad;
    $("enlace-privacidad").hidden = false;
  }

  Sesion.preparar($("boton-google"), entrar).catch((e) => { $("error-inicio").textContent = e.message; });
})();
