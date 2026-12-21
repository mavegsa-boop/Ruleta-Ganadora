// Módulo Sesion: botón oficial "Iniciar sesión con Google" (Google Identity Services).
window.Sesion = (() => {
  const URL_GOOGLE = "https://accounts.google.com/gsi/client?hl=es";

  function cargarGoogle() {
    return new Promise((listo, fallo) => {
      const s = document.createElement("script");
      s.src = URL_GOOGLE;
      s.async = true;
      s.onload = listo;
      s.onerror = () => fallo(new Error("No se pudo cargar el acceso de Google. Revisa tu internet o abre esta página en Chrome o Safari."));
      document.head.append(s);
    });
  }

  return {
    // alEntrar recibe el token firmado; el correo lo valida el servidor.
    async preparar(contenedor, alEntrar) {
      await cargarGoogle();
      google.accounts.id.initialize({
        client_id: window.CONFIG.clienteGoogle,
        callback: ({ credential }) => alEntrar(credential)
      });
      google.accounts.id.renderButton(contenedor, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "pill",
        width: Math.min(320, window.innerWidth - 40),
        locale: "es"
      });
    }
  };
})();
