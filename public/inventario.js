const consulta = document.getElementById('consulta');
const resultados = document.getElementById('resultados');
const aviso = document.getElementById('aviso');
let version = 0;

consulta.addEventListener('input', async () => {
  const actual = ++version;
  const texto = consulta.value.trim();
  resultados.replaceChildren();
  if (!texto) {
    aviso.textContent = 'Escribe parte del nombre.';
    return;
  }
  aviso.textContent = 'Buscando…';
  try {
    const parametros = new URLSearchParams({ q: texto });
    const respuesta = await fetch('/api/cuentas?' + parametros);
    if (actual !== version) return;
    if (respuesta.redirected) return location.assign('/login');
    if (!respuesta.ok) throw new Error('No se pudo consultar. Revisa tu sesión y rol.');
    const cuentas = await respuesta.json();
    if (actual !== version) return;
    for (const cuenta of cuentas) {
      const fila = document.createElement('li');
      fila.textContent = cuenta.nombre_usuario + ' (' + cuenta.tipo_usuario + ')';
      resultados.append(fila);
    }
    aviso.textContent = cuentas.length ? 'Coincidencias mostradas: ' + cuentas.length : 'Sin coincidencias.';
  } catch (error) {
    if (actual === version) aviso.textContent = error.message;
  }
});

async function mostrarUltimaImportacion() {
  const salida = document.getElementById('ultima-importacion');
  try {
    const respuesta = await fetch('/api/equipos/ultima-importacion');
    if (respuesta.redirected) return location.assign('/login');
    if (!respuesta.ok) throw new Error('No se pudo consultar la fecha.');
    const { utc } = await respuesta.json();
    const formato = new Intl.DateTimeFormat('es-MX', {
      timeZone: 'America/Tijuana', dateStyle: 'medium', timeStyle: 'short'
    });
    salida.textContent = utc ? 'Última importación (Tijuana): ' + formato.format(new Date(utc))
                             : 'Aún no hay equipos importados.';
  } catch (error) {
    salida.textContent = error.message;
  }
}

window.addEventListener('pageshow', mostrarUltimaImportacion);
