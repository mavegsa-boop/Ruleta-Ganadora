// Módulo Formulario: lectura y validación de los datos del cliente.
// La serie de la factura sale de la sucursal; el cliente solo elige tipo y número.
window.Formulario = (() => {
  const $ = (id) => document.getElementById(id);
  const CAMPOS = ["nombre", "celular", "dni", "sucursal", "tipo", "correlativo"];
  let series = {};

  const reglas = {
    nombre: (v) => (v.length >= 3 ? "" : "Escribe tu nombre y apellido."),
    celular: (v) => (/^9\d{8}$/.test(v) ? "" : "El celular tiene 9 dígitos y empieza con 9."),
    dni: (v) => (/^\d{8}$/.test(v) ? "" : "El DNI debe tener 8 dígitos."),
    sucursal: (v) => (v ? "" : "Elige la sucursal donde compraste."),
    tipo: (v) => (v ? "" : "Elige si tu comprobante es factura o boleta."),
    correlativo: (v) => (/^\d{1,7}$/.test(v) ? "" : "Escribe el número del comprobante, hasta 7 dígitos.")
  };

  const leer = () => ({
    nombre: $("nombre").value.trim().replace(/\s+/g, " "),
    celular: $("celular").value.replace(/\D/g, ""),
    dni: $("dni").value.trim(),
    sucursal: $("sucursal").value,
    tipo: $("tipo").value,
    correlativo: $("correlativo").value.replace(/\D/g, "")
  });

  function mostrarError(campo, texto) {
    const caja = campo === "tipo" || campo === "correlativo" ? "error-factura" : `error-${campo}`;
    $(caja).textContent = texto;
    $(campo).setAttribute("aria-invalid", String(Boolean(texto)));
  }

  function validar(datos) {
    const malos = CAMPOS.filter((campo) => {
      const texto = reglas[campo](datos[campo]);
      mostrarError(campo, texto);
      return texto;
    });
    if (malos.length) $(malos[0]).focus();
    return !malos.length;
  }

  function pintarSerie() {
    const serie = series[$("sucursal").value];
    $("serie").textContent = serie || "----";
  }

  return {
    preparar(alEnviar) {
      ["celular", "dni", "correlativo"].forEach((id) => {
        $(id).addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, ""); });
      });
      CAMPOS.forEach((campo) => $(campo).addEventListener("input", () => mostrarError(campo, "")));
      $("sucursal").addEventListener("change", pintarSerie);
      $("formulario").addEventListener("submit", (e) => {
        e.preventDefault();
        const datos = leer();
        if (validar(datos)) alEnviar(datos);
      });
    },
    // lista: [{ nombre, serie }]
    ponerSucursales(lista) {
      series = Object.fromEntries(lista.map((s) => [s.nombre, s.serie]));
      $("sucursal").replaceChildren(new Option("Elige una sucursal", ""), ...lista.map((s) => new Option(s.nombre, s.nombre)));
      pintarSerie();
    }
  };
})();
