let rolUsuario = 'clinico';
let idUsuario = null;
let eventosCalendario = [];
let mesActual = 10; // Noviembre (0-indexed: 10 = Nov, 11 = Dic)
let anioActual = 2026;

async function iniciarBioTrack() {
  const navRes = await fetch('/navbar.html');
  if (navRes.redirected) return location.assign('/login');
  document.getElementById('navbar').innerHTML = await navRes.text();

  const sesionRes = await fetch('/api/sesion');
  if (sesionRes.redirected) return location.assign('/login');
  const sesion = await sesionRes.json();
  rolUsuario = sesion.rol;
  idUsuario = sesion.id;

  document.getElementById('estado-sesion').textContent =
    `Sesión activa: ${sesion.nombre_usuario}  |  Perfil: ${rolUsuario.toUpperCase()}`;

  if (rolUsuario === 'admin' || rolUsuario === 'ingeniero') {
    document.getElementById('panel-form-mantenimiento').hidden = false;
    document.getElementById('form-programar-cal').hidden = false;
    document.getElementById('nav-gestion').hidden = false;
    document.getElementById('seccion-gestion').hidden = false;
  }

  if (rolUsuario === 'admin') {
    document.getElementById('bloque-select-ing-alta').hidden = false;
    document.getElementById('bloque-importar-excel').hidden = false;
    document.getElementById('bloque-solo-admin').hidden = false;
  }

  await cargarDashboard();
  await cargarMantenimientos();
}

async function cargarDashboard() {
  const res = await fetch('/api/dashboard');
  const { kpis, equipos, criticos, areas, ingenieros, calendario, pendientes } = await res.json();
  eventosCalendario = calendario;

  // Mostrar barra de pendientes si el ingeniero logueado tiene alertas
  if (rolUsuario === 'ingeniero' && pendientes.length > 0) {
    document.getElementById('barra-pendientes').hidden = false;
    document.getElementById('titulo-pendientes').textContent =
      `🔔 Tienes ${pendientes.length} mantenimiento(s) pendiente(s) en tus dispositivos asignados:`;
    document.getElementById('lista-pendientes').innerHTML = pendientes.map(p => `
      <div class="pendiente-item">
        <strong style="color:#b45309;">${p.tipo_alerta}</strong> — <b>${p.clave}</b> (${p.nombre})<br>
        <span>${p.detalle}</span><br>
        <small style="color:#64748b;">Área: ${p.area} | Fecha: ${p.fecha_ref} | Rol: <b>${p.rol_asignacion}</b></small>
      </div>
    `).join('');
  }

  document.getElementById('kpis').innerHTML = `
    <div class="kpi-card"><span>Total Equipos</span><strong>${kpis.total_equipos}</strong></div>
    <div class="kpi-card" style="border-top-color:#16a34a;"><span>Operativos</span><strong>${kpis.operativos}</strong></div>
    <div class="kpi-card" style="border-top-color:#d97706;"><span>En Mantenimiento</span><strong>${kpis.en_mantenimiento}</strong></div>
    <div class="kpi-card"><span>Valor Inventario</span><strong>$${Number(kpis.valor_inventario).toLocaleString('es-MX')}</strong></div>
    <div class="kpi-card"><span>Gasto Servicios</span><strong>$${Number(kpis.gasto_total_servicios).toLocaleString('es-MX')}</strong></div>
  `;

  if (criticos.length > 0) {
    document.getElementById('alerta-criticos').style.display = 'block';
    document.getElementById('lista-criticos').innerHTML = criticos.map(c =>
      `<li><b>${c.clave}</b> — ${c.nombre} (${c.marca_modelo}): Gasto acumulado <b>$${Number(c.gasto_equipo).toLocaleString('es-MX')}</b></li>`
    ).join('');
  }

  // Equipos permitidos para el ingeniero (Titular o Suplente habilitado) o todos si es Admin
  const equiposPermitidos = rolUsuario === 'ingeniero'
    ? equipos.filter(e => e.ingeniero_responsable_id === idUsuario || e.ingeniero_suplente_id === idUsuario)
    : equipos;

  const opcionesPermitidas = equiposPermitidos.length
    ? equiposPermitidos.map(e => `<option value="${e.clave}">${e.clave} — ${e.equipo} (${e.estado})</option>`).join('')
    : '<option value="">Sin equipos asignados</option>';

  document.getElementById('equipo_clave').innerHTML = opcionesPermitidas;
  document.getElementById('select-equipo-cal').innerHTML = opcionesPermitidas;

  document.getElementById('select-areas').innerHTML = areas.map(a =>
    `<option value="${a.id}">${a.nombre} (${a.piso})</option>`
  ).join('');

  const opcionesIng = '<option value="">-- Ninguno / Sin asignar --</option>' +
    ingenieros.map(i => `<option value="${i.id}">${i.nombre_usuario}</option>`).join('');
  document.getElementById('select-ingenieros-alta').innerHTML = opcionesIng;
  document.getElementById('select-ingenieros-titular').innerHTML = opcionesIng;
  document.getElementById('select-ingenieros-suplente').innerHTML = opcionesIng;

  document.getElementById('select-equipos-asignar').innerHTML = equipos.map(e =>
    `<option value="${e.clave}">${e.clave} — ${e.equipo} (Titular: ${e.ingeniero_titular}${e.ingeniero_suplente ? ' | Suplente: ' + e.ingeniero_suplente : ''})</option>`
  ).join('');

  renderizarTablaEquipos(equipos);
  renderizarCalendario();
}

function renderizarTablaEquipos(equipos) {
  const tbody = document.getElementById('tabla-equipos');
  tbody.innerHTML = equipos.map(e => {
    const claseBadge = e.estado === 'Operativo'
      ? 'badge-operativo'
      : (e.estado === 'Mantenimiento' ? 'badge-mantenimiento' : 'badge-baja');
    const fecha = new Date(e.actualizado_ts).toLocaleString('es-MX', { timeZone: 'America/Tijuana' });
    const esSuEquipo = (rolUsuario === 'admin') ||
      (rolUsuario === 'ingeniero' && (e.ingeniero_responsable_id === idUsuario || e.ingeniero_suplente_id === idUsuario));

    const respHtml = e.ingeniero_suplente
      ? `<strong style="color:#134074;">👨‍🔧 ${e.ingeniero_titular}</strong><br><small style="color:#0f766e; font-weight:600;">🔄 Suplente: ${e.ingeniero_suplente}</small>`
      : `<strong style="color:#134074;">👨‍🔧 ${e.ingeniero_titular}</strong>`;

    let acciones = '';
    if (e.estado === 'Operativo') {
      acciones += `
        <form action="/api/equipos/estado" method="POST" style="display:inline; margin:0;">
          <input type="hidden" name="clave" value="${e.clave}">
          <input type="hidden" name="estado" value="Mantenimiento">
          <button type="submit" class="btn-alerta" style="padding:5px 9px; font-size:12px; width:auto; margin:2px;">Reportar falla</button>
        </form>`;
    }
    if (esSuEquipo) {
      acciones += `
        <a href="/api/equipos/${e.clave}/certificado-oficial" class="btn-link" style="padding:5px 9px; font-size:12px; margin:2px; background:#0f766e;">📄 Certificado</a>`;
    }
    if (rolUsuario === 'admin') {
      acciones += `
        <form action="/api/equipos/eliminar" method="POST" style="display:inline; margin:2px;" onsubmit="return confirm('¿Dar de baja definitivamente el equipo ${e.clave}?');">
          <input type="hidden" name="clave" value="${e.clave}">
          <button type="submit" class="btn-peligro" style="padding:5px 9px; font-size:12px; width:auto; margin:0;">Eliminar</button>
        </form>`;
    }

    return `
      <tr>
        <td><b>${e.clave}</b></td>
        <td>${e.equipo}<br><small style="color:#64748b;">${e.marca_modelo}</small></td>
        <td>${e.clase_riesgo}</td>
        <td>${e.area}<br><small style="color:#64748b;">${e.piso}</small></td>
        <td>${respHtml}</td>
        <td><span class="badge ${claseBadge}">${e.estado}</span></td>
        <td>${e.total_servicios} serv.<br>$${Number(e.gasto_acumulado).toLocaleString('es-MX')}</td>
        <td><small>${fecha}</small></td>
        <td>${acciones || '—'}</td>
      </tr>
    `;
  }).join('');
}

// Renderizado del Calendario Mensual con puntitos
function renderizarCalendario() {
  const nombresMeses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  document.getElementById('cal-titulo-mes').textContent = `${nombresMeses[mesActual]} ${anioActual}`;

  const grid = document.getElementById('cal-grid');
  const diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  let html = diasSemana.map(d => `<div class="cal-dia-semana">${d}</div>`).join('');

  const primerDia = new Date(anioActual, mesActual, 1).getDay();
  const totalDias = new Date(anioActual, mesActual + 1, 0).getDate();

  for (let i = 0; i < primerDia; i++) {
    html += `<div class="cal-celda vacia"></div>`;
  }

  for (let dia = 1; dia <= totalDias; dia++) {
    const fechaStr = `${anioActual}-${String(mesActual + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const evs = eventosCalendario.filter(ev => ev.fecha === fechaStr);
    const dots = evs.map(ev =>
      `<span class="${ev.estado_prog === 'Completado' ? 'dot-completado' : 'dot-pendiente'}" title="${ev.equipo_clave}: ${ev.descripcion}"></span>`
    ).join('');

    html += `
      <div class="cal-celda" onclick="mostrarDetalleDia('${fechaStr}', this)">
        <strong style="font-size:13px;">${dia}</strong>
        <div class="cal-dots">${dots}</div>
      </div>`;
  }

  grid.innerHTML = html;
}

function mostrarDetalleDia(fechaStr, celda) {
  document.querySelectorAll('.cal-celda').forEach(c => c.classList.remove('activa'));
  if (celda) celda.classList.add('activa');

  const evs = eventosCalendario.filter(ev => ev.fecha === fechaStr);
  document.getElementById('detalle-dia-titulo').textContent = `📌 Programación del ${fechaStr}`;
  const cont = document.getElementById('detalle-dia-contenido');

  if (!evs.length) {
    cont.innerHTML = '<p style="color:#64748b; margin:0;">No hay mantenimientos preventivos programados para esta fecha.</p>';
    return;
  }

  cont.innerHTML = evs.map(ev => `
    <div style="padding:10px; border-left:4px solid ${ev.estado_prog === 'Completado' ? '#16a34a' : '#d97706'}; background:#f8fbff; border-radius:6px; margin-bottom:10px;">
      <b>${ev.equipo_clave}</b> — ${ev.equipo_nombre}<br>
      <span style="font-size:13px;">${ev.descripcion}</span><br>
      <small style="color:#64748b;">Área: ${ev.area} | Titular: <b>${ev.titular}</b>${ev.suplente ? ' (Suplente: ' + ev.suplente + ')' : ''}</small><br>
      <span class="badge ${ev.estado_prog === 'Completado' ? 'badge-operativo' : 'badge-mantenimiento'}" style="margin-top:4px;">${ev.estado_prog}</span>
    </div>
  `).join('');
}

document.getElementById('btn-mes-ant').addEventListener('click', () => {
  mesActual--;
  if (mesActual < 0) { mesActual = 11; anioActual--; }
  renderizarCalendario();
});

document.getElementById('btn-mes-sig').addEventListener('click', () => {
  mesActual++;
  if (mesActual > 11) { mesActual = 0; anioActual++; }
  renderizarCalendario();
});

const buscador = document.getElementById('buscador-keyup');
buscador.addEventListener('keyup', async () => {
  const q = buscador.value.trim();
  const res = await fetch('/api/equipos/buscar?q=' + encodeURIComponent(q));
  const equipos = await res.json();
  renderizarTablaEquipos(equipos);
  document.getElementById('aviso-busqueda').textContent = q
    ? `Coincidencias encontradas: ${equipos.length}`
    : 'Mostrando todos los equipos registrados.';
});

async function cargarMantenimientos() {
  const res = await fetch('/api/mantenimientos');
  const filas = await res.json();
  document.getElementById('tabla-mantenimientos').innerHTML = filas.map(m => `
    <tr>
      <td>#${m.id}</td>
      <td><b>${m.equipo_clave}</b><br><small style="color:#64748b;">${m.equipo_nombre}</small></td>
      <td>${m.tipo}</td>
      <td>${m.descripcion}</td>
      <td>${m.ingeniero}</td>
      <td>$${Number(m.costo_servicio).toLocaleString('es-MX')}</td>
      <td><small>${m.fecha_local}</small></td>
      <td>${m.pdf_nombre
        ? `<a href="/api/mantenimientos/${m.id}/pdf" style="color:#1d63b8; font-weight:600; text-decoration:none;">📄 ${m.pdf_nombre}</a>`
        : '<span style="color:#94a3b8;">Sin PDF</span>'}</td>
    </tr>
  `).join('');
}

iniciarBioTrack();

