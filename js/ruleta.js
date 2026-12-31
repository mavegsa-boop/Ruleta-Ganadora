// Módulo Ruleta: dibuja las aspas con los premios y las hace girar con CSS.
// El premio lo decide el servidor; aquí solo se anima hasta ese premio.
window.Ruleta = (() => {
  const RADIO = 367;
  const MINIMO_ASPAS = 6;
  const NARANJA = { fondo: "#ffb700", texto: "#06304f" };
  const CELESTE = { fondo: "#00bdf5", texto: "#06304f" };
  const AZUL = { fondo: "#00619f", texto: "#ffffff" };

  const disco = document.getElementById("aspas");
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  let aspas = [];

  const svg = (tipo, atributos) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tipo);
    Object.entries(atributos).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  const punto = (grados, r) => {
    const a = (grados - 90) * Math.PI / 180;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  };
  // Con cantidad impar, la última aspa va en azul para no juntar dos naranjas.
  const color = (i, total) => (total % 2 && i === total - 1 ? AZUL : i % 2 ? CELESTE : NARANJA);

  function enLineas(nombre) {
    const lineas = [];
    nombre.trim().split(/\s+/).forEach((palabra) => {
      const ultima = lineas.length - 1;
      if (ultima >= 0 && `${lineas[ultima]} ${palabra}`.length <= 11) lineas[ultima] += ` ${palabra}`;
      else lineas.push(palabra);
    });
    if (lineas.length > 3) lineas[2] += "…";
    return lineas.slice(0, 3);
  }

  // Hasta 9 aspas el nombre va de lado a lado; con más, va a lo largo del aspa para que no se achique.
  function texto(nombre, paso, tono) {
    const aLoLargo = paso < 40;
    const lineas = enLineas(nombre);
    const largo = Math.max(...lineas.map((l) => l.length));
    const cuerda = (r) => 2 * r * Math.sin((paso * Math.PI) / 360) * 0.86;
    const ancho = aLoLargo ? 175 : cuerda(255);
    const alto = aLoLargo ? cuerda(180) : 120;
    const letra = Math.max(15, Math.min(36, ancho / (largo * 0.56), alto / lineas.length));
    const t = svg("text", { class: "aspa-texto", fill: tono.texto, style: `font-size:${letra.toFixed(1)}px` });
    if (aLoLargo) t.setAttribute("transform", "translate(0 -230) rotate(-90)");
    const medio = aLoLargo ? 0 : -255;
    const inicio = medio - ((lineas.length - 1) * letra) / 2 + letra * 0.35;
    lineas.forEach((l, i) => {
      const s = svg("tspan", { x: 0, y: (inicio + i * letra).toFixed(1) });
      s.textContent = l;
      t.append(s);
    });
    return t;
  }

  function dibujar() {
    const paso = 360 / aspas.length;
    disco.replaceChildren(...aspas.map((premio, i) => {
      const tono = color(i, aspas.length);
      const g = svg("g", { transform: `rotate(${i * paso})` });
      g.append(
        svg("path", {
          d: `M0 0L${punto(-paso / 2, RADIO)}A${RADIO} ${RADIO} 0 0 1 ${punto(paso / 2, RADIO)}Z`,
          fill: tono.fondo, stroke: "#fff", "stroke-width": 5
        }),
        texto(premio.nombre, paso, tono)
      );
      return g;
    }));
    disco.setAttribute("aria-label", `Premios: ${[...new Set(aspas.map((p) => p.nombre))].join(", ")}`);
  }

  function anguloActual() {
    const m = new DOMMatrixReadOnly(getComputedStyle(disco).transform);
    return (Math.atan2(m.b, m.a) * 180 / Math.PI + 360) % 360;
  }

  // Congela el giro continuo en el ángulo que se ve en este momento.
  function congelar() {
    const angulo = anguloActual();
    disco.classList.remove("girando");
    disco.style.transition = "none";
    disco.style.transform = `rotate(${angulo}deg)`;
    disco.getBoundingClientRect();
    return angulo;
  }

  function elegirAspa(premio) {
    const iguales = aspas.flatMap((p, i) => (p.id === premio.id ? [i] : []));
    if (iguales.length) return iguales[Math.floor(Math.random() * iguales.length)];
    // El stock cambió entre el registro y el giro: se muestra el premio real en un aspa.
    aspas[0] = premio;
    dibujar();
    return 0;
  }

  return {
    // Cada premio sale una sola vez. Si hay pocos, el resto de casillas es SIGUE INTENTANDO. Siempre hay al menos una.
    ponerPremios(premios) {
      const unicos = [];
      premios.forEach((p) => { if (!unicos.some((u) => u.id === p.id)) unicos.push(p); });
      aspas = [...unicos];
      do aspas.push({ id: "SIGUE", nombre: "SIGUE INTENTANDO", sinPremio: true }); while (aspas.length < MINIMO_ASPAS);
      dibujar();
    },
    empezar() { disco.classList.add("girando"); },
    cancelar() { congelar(); },
    // premio null: la ruleta se detiene en cualquier aspa, sin premio (sigue intentando).
    detenerEn(premio) {
      const paso = 360 / aspas.length;
      const sinPremio = aspas.flatMap((p, i) => (p.sinPremio ? [i] : []));
      const indice = premio ? elegirAspa(premio) : sinPremio[Math.floor(Math.random() * sinPremio.length)];
      const desvio = (Math.random() - 0.5) * paso * 0.6;
      const actual = congelar();
      const destino = ((-indice * paso + desvio - actual) % 360 + 360) % 360;
      const vueltas = quieto.matches ? 0 : 4;
      const segundos = quieto.matches ? 1.5 : 5.5;
      disco.style.transition = `transform ${segundos}s cubic-bezier(.25, .34, .2, 1)`;
      disco.style.transform = `rotate(${actual + vueltas * 360 + destino}deg)`;
      return new Promise((r) => setTimeout(r, segundos * 1000 + 400));
    }
  };
})();
