// Página del asesor: entra con su clave, ve los premios pendientes, indica de qué sucursal sale el premio y valida o rechaza cada giro.
// La clave se guarda solo en memoria. Todos los datos los valida el Apps Script.
(() => {
  const $ = (id) => document.getElementById(id);
  const TEXTO_ERROR = "No pudimos conectarnos. Revisa tu internet y vuelve a intentar.";
  const params = new URLSearchParams(location.search);
  const tokenQR = (params.get("t") || "").replace(/[^a-zA-Z0-9]/g, "");
  let clave = "";
  let asesor = null;
  let actual = null;
  let salidas = [];
  let premioActual = "";

  async function pedir(accion, datos = {}) {
    let r;
    try {
      r = await fetch(window.CONFIG.urlAppsScript, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ accion, clave, ...datos })
      });
    } catch {
      throw new Error(TEXTO_ERROR);
    }
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Algo falló. Vuelve a intentar.");
    return j;
  }

  function ir(nombre) {
    ["clave", "lista", "detalle"].forEach((p) => { $(`pantalla-${p}`).hidden = p !== nombre; });
    window.scrollTo(0, 0);
    $(`pantalla-${nombre}`).querySelector("h1").focus({ preventScroll: true });
  }

  function pintarLista(pendientes) {
    const cuerpo = $("tabla-pendientes").querySelector("tbody");
    cuerpo.replaceChildren(...pendientes.map((p) => {
      const tr = document.createElement("tr");
      tr.tabIndex = 0;
      tr.append(celda(p.fecha), celda(p.sucursal), celda(p.nombre), celda(p.premio), celda(p.factura));
      if (p.vencido) tr.querySelector("td").classList.add("vencido");
      tr.addEventListener("click", () => abrirGiro(p.token));
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrirGiro(p.token); });
      return tr;
    }));
    $("tabla-pendientes").hidden = !pendientes.length;
    $("sin-pendientes").hidden = pendientes.length > 0;
  }

  function celda(texto) {
    const td = document.createElement("td");
    td.textContent = texto;
    return td;
  }

  async function cargarLista() {
    $("error-clave").textContent = "";
    const r = await pedir("asesorLogin");
    asesor = r.asesor;
    $("info-asesor").textContent = `${asesor.nombre} · ${asesor.sucursal}`;
    pintarLista(r.pendientes);
    ir("lista");
  }

  // Lista obligatoria: empieza sin elegir. Las sucursales sin ese premio no se pueden marcar.
  function pintarSalidas(lista) {
    salidas = lista || [];
    const opcion = (texto, valor, apagada) => {
      const o = document.createElement("option");
      o.textContent = texto; o.value = valor; o.disabled = Boolean(apagada);
      return o;
    };
    $("salida").replaceChildren(opcion("Elige la sucursal", ""), ...salidas.map((s) =>
      opcion(s.sucursal + (s.factura ? " (factura)" : s.disponible ? "" : " (sin stock)"), s.sucursal, !s.disponible)));
    $("salida").value = "";
    elegirSalida();
    if (!salidas.length) $("ayuda-salida").textContent = "Falta publicar la nueva versión del Apps Script.";
  }

  function elegirSalida() {
    const s = salidas.find((x) => x.sucursal === $("salida").value);
    $("validar").disabled = !s;
    $("ayuda-salida").textContent = s ? `Entrega: ${premioActual} · ${s.marca}` : "Elígela para poder validar.";
  }

  async function abrirGiro(token) {
    actual = token;
    $("error-detalle").textContent = "";
    $("estado-entrega").hidden = true;
    try {
      const r = await pedir("asesorDetalle", { token });
      const e = r.entrega;
      const datos = [
        ["Cliente", e.nombre], ["Correo", e.correo], ["Celular", e.celular],
        ["Comprobante", e.factura], ["Sucursal", e.sucursal], ["Premio", e.premio]
      ];
      $("detalle").replaceChildren(...datos.flatMap(([t, v]) => {
        const dt = document.createElement("dt"); dt.textContent = t;
        const dd = document.createElement("dd"); dd.textContent = v || "";
        return [dt, dd];
      }));
      premioActual = e.premio.split(" · ")[0];
      pintarSalidas(r.salidas);
      const pendiente = e.estado === "PENDIENTE";
      $("acciones").hidden = !pendiente;
      $("estado-entrega").hidden = pendiente;
      $("estado-entrega").textContent = pendiente ? "" : `Este premio ya está ${e.estado.toLowerCase()}.`;
      ir("detalle");
    } catch (err) {
      if (tokenQR) { $("error-clave").textContent = err.message; ir("clave"); }
      else { alert(err.message); }
    }
  }

  async function decidir(accion, datos = {}) {
    const botones = [$("validar"), $("rechazar"), $("salida")];
    botones.forEach((b) => { b.disabled = true; });
    $("error-detalle").textContent = "";
    try {
      await pedir(accion, { token: actual, ...datos });
      await cargarLista();
    } catch (err) {
      $("error-detalle").textContent = err.message;
    } finally {
      botones.forEach((b) => { b.disabled = false; });
      $("validar").disabled = !$("salida").value;
    }
  }

  $("form-clave").addEventListener("submit", async (e) => {
    e.preventDefault();
    clave = $("clave").value.trim();
    if (!clave) { $("error-clave").textContent = "Escribe tu clave."; return; }
    try {
      if (tokenQR) {
        await cargarLista().catch(() => {});
        await abrirGiro(tokenQR);
      } else {
        await cargarLista();
      }
    } catch (err) {
      $("error-clave").textContent = err.message;
    }
  });

  $("actualizar").addEventListener("click", () => cargarLista().catch((err) => alert(err.message)));
  $("validar").addEventListener("click", () => decidir("asesorValidar", { sucursalEntrega: $("salida").value }));
  $("salida").addEventListener("change", elegirSalida);
  $("rechazar").addEventListener("click", () => {
    if (confirm("¿Rechazar este premio? La unidad vuelve al stock.")) decidir("asesorRechazar");
  });
  $("volver").addEventListener("click", () => cargarLista().catch((err) => alert(err.message)));

  if (tokenQR) $("info-asesor").textContent = "Escanea el código y escribe tu clave.";
})();
