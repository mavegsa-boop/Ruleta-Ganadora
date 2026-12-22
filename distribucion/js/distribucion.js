// Distribución: entra con Google (solo cuentas de distribuidor) y guarda cada sucursal como card en estado Enviado.
// Una card por sucursal. Las cards viven en la hoja Distribuciones del Apps Script.
(() => {
  const $ = (id) => document.getElementById(id);
  let credencial = "";
  let pendientes = [];
  let editando = ""; // sucursal que se está editando (vacío = no hay edición)

  async function pedir(accion, datos = {}) {
    let r;
    try {
      r = await fetch(window.CONFIG.urlAppsScript, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ accion, credencial, ...datos })
      });
    } catch {
      throw new Error("No pudimos conectarnos. Revisa tu internet y vuelve a intentar.");
    }
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Algo falló. Vuelve a intentar.");
    return j;
  }

  function celda(t, clase) {
    const td = document.createElement("td");
    td.textContent = t;
    if (clase) td.className = clase;
    return td;
  }

  function pintarPendientes() {
    $("pendientes").replaceChildren(...pendientes.map((p, i) => {
      const tr = document.createElement("tr");
      const quitar = document.createElement("button");
      quitar.className = "quitar";
      quitar.type = "button";
      quitar.textContent = "Quitar";
      quitar.addEventListener("click", () => { pendientes.splice(i, 1); pintarPendientes(); });
      const cant = document.createElement("input");
      cant.type = "number";
      cant.min = "1";
      cant.max = "9999";
      cant.value = String(p.cantidad);
      cant.className = "cant-linea";
      cant.setAttribute("aria-label", `Cantidad de ${p.item}`);
      cant.addEventListener("change", () => {
        const v = Math.floor(Number(cant.value));
        if (v >= 1 && v <= 9999) { pendientes[i].cantidad = v; } else { cant.value = String(p.cantidad); }
        pintarPendientes();
      });
      const tdCant = document.createElement("td");
      tdCant.className = "num";
      tdCant.append(cant);
      const editar = document.createElement("button");
      editar.className = "editar-linea";
      editar.type = "button";
      editar.textContent = "Cambiar";
      editar.addEventListener("click", () => {
        $("marca").value = p.marca;
        $("item").value = p.item;
        $("cantidad").value = String(p.cantidad);
        pendientes.splice(i, 1);
        pintarPendientes();
        $("item").focus();
      });
      const td = document.createElement("td");
      td.append(editar, " ", quitar);
      tr.append(celda(p.marca), celda(p.item), tdCant, td);
      return tr;
    }));
    $("vacio").hidden = pendientes.length > 0;
    $("guardar").disabled = pendientes.length === 0;
  }

  function pintarCards(cards) {
    $("sin-cards").hidden = cards.length > 0;
    $("cards").replaceChildren(...cards.map((c) => {
      const card = document.createElement("article");
      card.className = "card";
      const cab = document.createElement("header");
      const h = document.createElement("h3");
      h.textContent = c.sucursal;
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = c.estado;
      cab.append(h, chip);
      const lista = document.createElement("ul");
      lista.replaceChildren(...c.items.map((it) => {
        const li = document.createElement("li");
        const izq = document.createElement("span");
        izq.textContent = `${it.marca} · ${it.item}` + (it.estado === "Confirmada" ? " (llegó)" : "");
        const der = document.createElement("strong");
        der.textContent = `× ${it.cantidad}`;
        li.append(izq, der);
        return li;
      }));
      const fecha = document.createElement("p");
      fecha.className = "fecha";
      fecha.textContent = `Actualizada: ${c.actualizada}`;
      card.append(cab, lista, fecha);
      if (c.estado === "Enviado") {
        const lapiz = document.createElement("button");
        lapiz.className = "editar";
        lapiz.type = "button";
        lapiz.setAttribute("aria-label", `Editar ${c.sucursal}`);
        lapiz.textContent = "✎ EDITAR";
        lapiz.addEventListener("click", () => empezarEdicion(c));
        cab.insertBefore(lapiz, cab.querySelector(".chip").nextSibling);

        const llego = document.createElement("button");
        llego.className = "boton llego";
        llego.type = "button";
        llego.textContent = "Llegó a sucursal";
        llego.addEventListener("click", async () => {
          if (!confirm(`¿Confirmas que llegaron los ítems a ${c.sucursal}? Se suman al stock.`)) return;
          llego.disabled = true;
          $("error").textContent = "";
          try {
            const r = await pedir("distribucionConfirmar", { sucursal: c.sucursal });
            pintarCards(r.cards);
          } catch (e) {
            $("error").textContent = e.message;
            llego.disabled = false;
          }
        });
        card.append(llego);
      }
      return card;
    }));
  }

  // Carga en el formulario los ítems Enviado de la card, para corregirlos antes de que llegue.
  function empezarEdicion(c) {
    const sucursal = c.sucursal;
    editando = sucursal;
    $("sucursal").value = sucursal;
    $("sucursal").dataset.anterior = sucursal;
    pendientes = c.items.filter((it) => it.estado === "Enviado").map((it) => ({ marca: it.marca, item: it.item, cantidad: it.cantidad }));
    pintarPendientes();
    $("guardar").textContent = "GUARDAR CAMBIOS";
    $("cancelar").hidden = false;
    $("titulo-form").textContent = `Editando ${sucursal}`;
    $("error").textContent = "";
    $("contenido").querySelector(".formulario").scrollIntoView({ behavior: "smooth" });
  }

  function terminarEdicion() {
    editando = "";
    pendientes = [];
    $("guardar").textContent = "GUARDAR";
    $("cancelar").hidden = true;
    $("titulo-form").textContent = "Nueva distribución";
    pintarPendientes();
  }

  $("cancelar").addEventListener("click", terminarEdicion);

  async function entrar(token) {
    credencial = token;
    $("error-acceso").textContent = "";
    try {
      const r = await pedir("distribucionLogin");
      $("correo").textContent = r.correo;
      $("acceso").hidden = true;
      $("contenido").hidden = false;
      pintarCards(r.cards);
    } catch (e) {
      $("error-acceso").textContent = e.message;
    }
  }

  $("agregar").addEventListener("click", () => {
    const cantidad = Math.floor(Number($("cantidad").value));
    $("error").textContent = "";
    if (!$("sucursal").value) { $("error").textContent = "Elige la sucursal primero."; return; }
    if (!(cantidad >= 1 && cantidad <= 9999)) { $("error").textContent = "La cantidad debe estar entre 1 y 9999."; return; }
    const marca = $("marca").value;
    const item = $("item").value;
    const igual = pendientes.find((p) => p.marca === marca && p.item === item);
    if (igual) igual.cantidad += cantidad; else pendientes.push({ marca, item, cantidad });
    $("cantidad").value = "1";
    pintarPendientes();
  });

  $("sucursal").addEventListener("change", () => {
    if (pendientes.length && !confirm("Cambiar de sucursal borra los ítems que aún no guardaste. ¿Continuar?")) {
      $("sucursal").value = $("sucursal").dataset.anterior;
      return;
    }
    if (editando) terminarEdicion();
    pendientes = [];
    $("sucursal").dataset.anterior = $("sucursal").value;
    pintarPendientes();
  });

  $("guardar").addEventListener("click", async () => {
    $("error").textContent = "";
    $("guardar").disabled = true;
    try {
      const accion = editando ? "distribucionEditar" : "distribucionGuardar";
      const r = await pedir(accion, { sucursal: $("sucursal").value, items: pendientes });
      if (editando) terminarEdicion();
      pendientes = [];
      pintarPendientes();
      pintarCards(r.cards);
    } catch (e) {
      $("error").textContent = e.message;
      $("guardar").disabled = pendientes.length === 0;
    }
  });

  window.CATALOGO && [["sucursal", CATALOGO.sucursales], ["marca", CATALOGO.marcas], ["item", CATALOGO.items]]
    .forEach(([id, lista]) => $(id).replaceChildren(...lista.map((v) => new Option(v, v))));
  $("sucursal").dataset.anterior = $("sucursal").value;
  pintarPendientes();

  Sesion.preparar($("boton-google"), entrar).catch((e) => { $("error-acceso").textContent = e.message; });
})();
