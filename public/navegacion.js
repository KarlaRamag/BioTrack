async function configurarNavegacion() {
  const estado = document.getElementById('estado-sesion');

  try {
    const respuestaMenu = await fetch('/navbar.html');
    if (respuestaMenu.redirected) {
      window.location.href = '/login';
      return;
    }
    if (!respuestaMenu.ok) throw new Error('No se pudo cargar el menú.');

    document.getElementById('navbar').innerHTML = await respuestaMenu.text();

    const respuestaUsuario = await fetch('/tipo-usuario');
    if (respuestaUsuario.redirected) {
      window.location.href = '/login';
      return;
    }
    if (!respuestaUsuario.ok) throw new Error('No se pudo consultar la sesión.');

    const usuario = await respuestaUsuario.json();
    const rol = usuario.tipo_usuario;
    if (!['admin', 'medico', 'paciente'].includes(rol)) {
      throw new Error('Cierra la sesión y vuelve a entrar para cargar tu rol.');
    }

    const menu = document.getElementById('menu');
    function agregarEnlace(texto, destino) {
      const elemento = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.textContent = texto;
      enlace.href = destino;
      elemento.appendChild(enlace);
      menu.appendChild(elemento);
    }

    if (rol === 'admin' || rol === 'medico') {
      const panelPacientes = document.getElementById('panel-pacientes');
      if (panelPacientes) panelPacientes.hidden = false;
      agregarEnlace('Pacientes', '/pacientes');
      agregarEnlace('Buscar pacientes', '/#panel-pacientes');
      agregarEnlace('Ordenar pacientes', '/ordenar-pacientes');
      agregarEnlace('Ver Médicos', '/medicos'); // <-- ENLACE EN LA BARRA PARA ADMIN Y MEDICO
    }

    if (rol === 'admin') {
      const panelMedicos = document.getElementById('panel-medicos');
      if (panelMedicos) panelMedicos.hidden = false;
      agregarEnlace('Registrar médico', '/#panel-medicos');
      agregarEnlace('Ver usuarios', '/ver-usuarios');
      agregarEnlace('Cuentas e inventario', '/inventario.html');
    }

    if (rol === 'paciente') {
      const panelPersonal = document.getElementById('panel-personal');
      if (panelPersonal) panelPersonal.hidden = false;
      agregarEnlace('Mis datos', '/mis-datos');
    }

    estado.textContent = `Usuario: ${usuario.nombre_usuario} | Rol: ${rol}`;
  } catch (error) {
    estado.textContent = error.message;
    console.error(error);
  }
}

configurarNavegacion();


