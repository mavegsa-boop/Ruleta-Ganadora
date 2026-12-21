// Módulo Formulario: lectura y validación de los datos del cliente.
window.Formulario = (() => {
  const $ = (id) => document.getElementById(id);

  const reglas = {
    nombre: (v) => (v.length >= 3 ? "" : "Escribe tu nombre y apellido."),
    dni: (v) => (/^\d{8}$/.test(v) ? "" : "El DNI debe tener 8 dígitos."),
    factura: (v) => (/^[FB][A-Z0-9]{3}-\d{1,8}$/.test(v) ? "" : "Escríbelo como aparece en tu comprobante, por ejemplo F011-3456."),
    sucursal: (v) => (v ? "" : "Elige la sucursal donde compraste.")
  };

  const leer = () => ({
    nombre: $("nombre").value.trim().replace(/\s+/g, " "),
    dni: $("dni").value.trim(),
    factura: $("factura").value.toUpperCase().replace(/\s+/g, ""),
    sucursal: $("sucursal").value
  });

  function mostrarError(campo, texto) {
    $(`error-${campo}`).textContent = texto;
    $(campo).setAttribute("aria-invalid", String(Boolean(texto)));
  }

  function validar(datos) {
    const malos = Object.keys(reglas).filter((campo) => {
      const texto = reglas[campo](datos[campo]);
      mostrarError(campo, texto);
      return texto;
    });
    if (malos.length) $(malos[0]).focus();
    return !malos.length;
  }

  return {
    preparar(alEnviar) {
      $("dni").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, ""); });
      Object.keys(reglas).forEach((campo) => $(campo).addEventListener("input", () => mostrarError(campo, "")));
      $("formulario").addEventListener("submit", (e) => {
        e.preventDefault();
        const datos = leer();
        if (validar(datos)) alEnviar(datos);
      });
    },
    ponerSucursales(lista) {
      $("sucursal").replaceChildren(new Option("Elige una sucursal", ""), ...lista.map((s) => new Option(s, s)));
    }
  };
})();
