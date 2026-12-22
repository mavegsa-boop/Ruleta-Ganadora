// Distribución: entra con Google (solo cuentas de distribuidor) y guarda cada sucursal como card en estado Enviado.
// Una card por sucursal. Las cards viven en la hoja Distribuciones del Apps Script.
(() => {
  const $ = (id) => document.getElementById(id);
  let credencial = "";
  let pendientes = [];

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
      const td = document.createElement("td");
      td.append(quitar);
      tr.append(celda(p.marca), celda(p.item), celda(String(p.cantidad), "num"), td);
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
    pendientes = [];
    $("sucursal").dataset.anterior = $("sucursal").value;
    pintarPendientes();
  });

  $("guardar").addEventListener("click", async () => {
    $("error").textContent = "";
    $("guardar").disabled = true;
    try {
      const r = await pedir("distribucionGuardar", { sucursal: $("sucursal").value, items: pendientes });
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
