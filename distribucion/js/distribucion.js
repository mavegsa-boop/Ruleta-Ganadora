// Distribución: arma una lista de ítems por sucursal y la guarda como card en estado Enviado.
// Una card por sucursal: si ya existe, GUARDAR agrega los ítems a esa card.
// Por ahora se guarda en este navegador (localStorage). Falta conectarlo a la hoja.
(() => {
  const $ = (id) => document.getElementById(id);
  const CLAVE = 'ruleta_distribuciones_v1';
  let pendientes = [];
  let guardadas = leer();

  function leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; }
  }
  function escribir() { localStorage.setItem(CLAVE, JSON.stringify(guardadas)); }

  function llenar(select, lista) {
    select.replaceChildren(...lista.map((v) => new Option(v, v)));
  }

  function pintarPendientes() {
    const cuerpo = $("pendientes");
    cuerpo.replaceChildren(...pendientes.map((p, i) => {
      const tr = document.createElement("tr");
      tr.append(celda(p.marca), celda(p.item), celdaNum(p.cantidad));
      const td = document.createElement("td");
      const quitar = document.createElement("button");
      quitar.className = "quitar";
      quitar.type = "button";
      quitar.textContent = "Quitar";
      quitar.addEventListener("click", () => { pendientes.splice(i, 1); pintarPendientes(); });
      td.append(quitar);
      tr.append(td);
      return tr;
    }));
    $("vacio").hidden = pendientes.length > 0;
    $("guardar").disabled = pendientes.length === 0;
  }

  function celda(t) { const td = document.createElement("td"); td.textContent = t; return td; }
  function celdaNum(n) { const td = celda(String(n)); td.className = "num"; return td; }

  function pintarCards() {
    $("sin-cards").hidden = guardadas.length > 0;
    $("cards").replaceChildren(...guardadas.map((c) => {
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
        izq.textContent = `${it.marca} · ${it.item}`;
        const der = document.createElement("strong");
        der.textContent = `× ${it.cantidad}`;
        li.append(izq, der);
        return li;
      }));
      const fecha = document.createElement("p");
      fecha.className = "fecha";
      fecha.textContent = `Actualizada: ${c.actualizada}`;
      card.append(cab, lista, fecha);
      return card;
    }));
  }

  function ahoraTexto() {
    return new Date().toLocaleString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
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
      $("sucursal").value = $("sucursal").dataset.anterior || $("sucursal").value;
      return;
    }
    pendientes = [];
    $("sucursal").dataset.anterior = $("sucursal").value;
    pintarPendientes();
  });

  $("guardar").addEventListener("click", () => {
    const sucursal = $("sucursal").value;
    const ahora = ahoraTexto();
    let card = guardadas.find((c) => c.sucursal === sucursal);
    if (!card) {
      card = { sucursal, estado: "Enviado", items: [], actualizada: ahora };
      guardadas.push(card);
    }
    pendientes.forEach((p) => {
      const igual = card.items.find((it) => it.marca === p.marca && it.item === p.item);
      if (igual) igual.cantidad += p.cantidad; else card.items.push({ ...p });
    });
    card.estado = "Enviado";
    card.actualizada = ahora;
    escribir();
    pendientes = [];
    pintarPendientes();
    pintarCards();
  });

  llenar($("sucursal"), window.CATALOGO.sucursales);
  llenar($("marca"), window.CATALOGO.marcas);
  llenar($("item"), window.CATALOGO.items);
  $("sucursal").dataset.anterior = $("sucursal").value;
  pintarPendientes();
  pintarCards();
})();
