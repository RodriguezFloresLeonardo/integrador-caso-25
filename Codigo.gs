/**
 * PRODUCCIÓN DIARIA DE UNA PANADERÍA MAYORISTA (caso 25)
 * Herramienta: Google Apps Script. Corre en los servidores de Google.
 *
 * Qué hace:
 *   1. Guarda cada pedido que una tienda manda por Google Forms.
 *   2. A las 18:00 junta los pedidos que tocan para mañana.
 *   3. Suma cuántas piezas se producen de cada pan.
 *   4. Genera dos PDF: hoja de producción y ruta de reparto.
 *   5. Los manda por correo y reporta los pedidos con error.
 *
 * Restricción: un pedido que llega DESPUÉS de las 17:00 no entra a la
 * producción de mañana, sino a la del día siguiente.
 */

const ZONA = 'America/Mexico_City';
const FORMATO = 'yyyy-MM-dd HH:mm:ss';   // así se maneja toda fecha dentro del código
const CADA_MINUTOS = 5;                  // cada cuánto se revisa el reloj (1, 5, 10, 15 o 30)
const MAX_INTENTOS = 3;                  // si algo falla a las 18:00, se reintenta 3 veces

// Nombres de las pestañas de la hoja de cálculo
const H = {
  config: 'Config', tiendas: 'Tiendas', panes: 'Panes',
  pedidos: 'Pedidos', producciones: 'Producciones'
};

// ===================================================================
// 1. DISPARADORES: lo que arranca el proceso sin que nadie lo toque
// ===================================================================

/** Disparador 1: se ejecuta solo cada vez que una tienda envía el formulario. */
function alRecibirPedido(e) {
  const recibido = Utilities.formatDate(e.response.getTimestamp(), ZONA, FORMATO);
  const respuestas = e.response.getItemResponses();
  const tienda = respuestas[0].getResponse();          // la primera pregunta es la tienda
  const renglones = [];

  // Las demás preguntas son los panes: el título de la pregunta es el nombre del pan
  respuestas.slice(1).forEach(function (r) {
    const cantidad = String(r.getResponse()).trim();
    if (cantidad !== '' && Number(cantidad) !== 0) {
      renglones.push([aDate_(recibido), tienda, r.getItem().getTitle(), cantidad, '', '', '']);
    }
  });

  if (renglones.length > 0) agregarRenglones_(H.pedidos, renglones);
  confirmarPedido_(tienda, recibido, renglones.length);
}

/**
 * Disparador 2: se ejecuta solo cada 5 minutos (CADA_MINUTOS) y revisa el reloj.
 * Si ya son las 18:00 y la producción de mañana no está hecha, la hace.
 */
function revisarReloj() {
  const candado = LockService.getScriptLock();         // evita que corran dos a la vez
  if (!candado.tryLock(1000)) return;
  try {
    const config = leerConfig_();
    const horaActual = Utilities.formatDate(new Date(), ZONA, 'HH:mm');
    if (horaActual < config.horaProduccion) return;    // todavía no es hora
    if (yaTermino_(sumarDias_(config.hoy, 1))) return; // ya se hizo hoy
    ejecutarProduccion_(config);
  } finally {
    candado.releaseLock();
  }
}

// ===================================================================
// 2. PROCESO PRINCIPAL
// ===================================================================

/** Hace todo el proceso de las 18:00, de principio a fin. */
function ejecutarProduccion_(config) {
  const fecha = sumarDias_(config.hoy, 1);             // se produce para mañana
  try {
    const tiendas = leerTiendas_();
    const panes = leerPanes_();
    const pedidos = clasificarPedidos_(leerPedidos_(), tiendas, panes, config.horaCorte, fecha);
    const incluidos = pedidos.filter(function (p) { return p.estado === 'Incluido'; });

    const produccion = calcularProduccion_(incluidos, panes);
    const rutas = armarRutas_(incluidos, tiendas);

    const pdfs = [];
    if (incluidos.length > 0) {
      pdfs.push(crearPdfProduccion_(fecha, produccion));
      pdfs.push(crearPdfRutas_(fecha, rutas));
    }

    guardarEstados_(pedidos);
    enviarCorreos_(config, fecha, pedidos, produccion, rutas, pdfs);
    registrarProduccion_(fecha, 'Terminada', incluidos, produccion);
  } catch (error) {
    registrarProduccion_(fecha, 'Falló: ' + error.message, [], []);
    avisarFalla_(config, fecha, error);
    throw error;                                       // queda también en "Ejecuciones"
  }
}

/**
 * Decide qué pasa con cada pedido. Le pone fecha de producción, estado y nota.
 * Estados: Incluido, Programado (es para otro día), Error, No producido (su día ya pasó).
 */
function clasificarPedidos_(pedidos, tiendas, panes, horaCorte, fecha) {
  const buscarTienda = crearBuscador_(tiendas);
  const buscarPan = crearBuscador_(panes);
  const vistos = {};

  pedidos.forEach(function (p) {
    const tienda = buscarTienda(p.tienda);
    const pan = buscarPan(p.pan);
    p.fechaProduccion = p.recibido ? fechaDeProduccion_(p.recibido, horaCorte) : '';

    const problemas = [];
    if (!p.recibido) problemas.push('falta la fecha y hora o no se entiende');
    if (!tienda) problemas.push('la tienda "' + p.tienda + '" no está en el catálogo');
    if (!pan) problemas.push('el pan "' + p.pan + '" no está en el catálogo');
    if (!esCantidadValida_(p.cantidad)) {
      problemas.push('la cantidad "' + p.cantidad + '" no es un número entero mayor que cero');
    }

    if (problemas.length === 0) {
      p.tienda = tienda.nombre;                        // nombre oficial del catálogo
      p.pan = pan.nombre;
      p.cantidad = Number(p.cantidad);
      const clave = [p.recibido, p.tienda, p.pan, p.cantidad].join('|');
      if (vistos[clave]) problemas.push('renglón repetido');
      vistos[clave] = true;
    }

    p.nota = problemas.join('; ');
    if (problemas.length > 0) p.estado = 'Error';
    else if (p.fechaProduccion === fecha) p.estado = 'Incluido';
    else if (p.fechaProduccion > fecha) p.estado = 'Programado';
    else if (p.estadoAnterior !== 'Incluido') p.estado = 'No producido';
    else p.estado = 'Producido';
    if (p.estadoAnterior === 'Producido') p.estado = 'Producido';
  });
  return pedidos;
}

/**
 * LA RESTRICCIÓN DEL CASO.
 * Hasta las 17:00:00 -> se produce mañana. Después -> se produce pasado mañana.
 */
function fechaDeProduccion_(recibido, horaCorte) {
  const dia = recibido.substring(0, 10);
  const hora = recibido.substring(11);
  return sumarDias_(dia, hora <= horaCorte + ':00' ? 1 : 2);
}

/** Suma las piezas de cada pan y calcula cuántas charolas ocupa. */
function calcularProduccion_(incluidos, panes) {
  return panes.map(function (pan) {
    const piezas = sumarPiezas_(incluidos.filter(function (p) { return p.pan === pan.nombre; }));
    return { pan: pan.nombre, piezas: piezas, porCharola: pan.porCharola,
             charolas: Math.ceil(piezas / pan.porCharola) };
  }).filter(function (r) { return r.piezas > 0; });
}

/** Agrupa las tiendas con pedido por ruta y las ordena según su número de parada. */
function armarRutas_(incluidos, tiendas) {
  const rutas = {};
  tiendas.slice().sort(function (a, b) { return a.parada - b.parada; }).forEach(function (t) {
    const suyos = incluidos.filter(function (p) { return p.tienda === t.nombre; });
    if (suyos.length === 0) return;                    // sin pedido no se visita
    const porPan = {};
    suyos.forEach(function (p) { porPan[p.pan] = (porPan[p.pan] || 0) + p.cantidad; });
    if (!rutas[t.ruta]) rutas[t.ruta] = [];
    rutas[t.ruta].push({ tienda: t.nombre, direccion: t.direccion,
                         porPan: porPan, piezas: sumarPiezas_(suyos) });
  });
  return Object.keys(rutas).sort().map(function (nombre) {
    return { ruta: nombre, paradas: rutas[nombre] };
  });
}

// ===================================================================
// 3. FUNCIONES PEQUEÑAS DE CÁLCULO
// ===================================================================

/** Suma las piezas de una lista de pedidos, producciones o paradas. */
function sumarPiezas_(lista) {
  return lista.reduce(function (total, x) {
    return total + (x.cantidad === undefined ? x.piezas : x.cantidad);
  }, 0);
}

function esCantidadValida_(cantidad) {
  const n = Number(cantidad);
  return String(cantidad).trim() !== '' && Number.isInteger(n) && n > 0;
}

/** Suma días a una fecha escrita como 'yyyy-MM-dd'. */
function sumarDias_(dia, dias) {
  const p = dia.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + dias)).toISOString().substring(0, 10);
}

/** Quita acentos, mayúsculas y espacios de más: " Bolíllo " -> "bolillo". */
function normalizar_(texto) {
  return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Devuelve una función que busca en un catálogo por nombre o por "Otros nombres". */
function crearBuscador_(catalogo) {
  const indice = {};
  catalogo.forEach(function (x) {
    [x.nombre].concat(String(x.otrosNombres).split(',')).forEach(function (n) {
      if (normalizar_(n) !== '') indice[normalizar_(n)] = x;
    });
  });
  return function (texto) { return indice[normalizar_(texto)]; };
}

/**
 * Convierte lo que haya en la celda a 'yyyy-MM-dd HH:mm:ss'. Si no se entiende, ''.
 * Acepta fechas de Sheets, '2026-12-07 17:05' y '07/12/2026 5:05 p.m.' (día/mes/año).
 */
function leerFechaHora_(valor) {
  if (valor instanceof Date) return Utilities.formatDate(valor, ZONA, FORMATO);
  const t = String(valor).trim().toLowerCase().replace('t', ' ');
  let a, m, d;
  let f = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (f) { a = +f[1]; m = +f[2]; d = +f[3]; }
  else {
    f = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (!f) return '';
    d = +f[1]; m = +f[2]; a = +f[3];
  }
  const h = t.substring(f[0].length).match(/^[\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(a|p)?/);
  if (!h) return '';                                   // sin hora no se sabe si pasó el corte
  let hora = +h[1];
  if (h[4] === 'p' && hora < 12) hora += 12;
  if (h[4] === 'a' && hora === 12) hora = 0;
  const dia = a + '-' + dosDigitos_(m) + '-' + dosDigitos_(d);
  const existe = m >= 1 && m <= 12 && d >= 1 && sumarDias_(dia, 0) === dia;  // descarta 31/02
  if (!existe || hora > 23 || +h[2] > 59) return '';
  return dia + ' ' + dosDigitos_(hora) + ':' + h[2] + ':' + (h[3] || '00');
}

function dosDigitos_(n) { return ('0' + n).slice(-2); }

function aDate_(texto) { return Utilities.parseDate(texto, ZONA, FORMATO); }

/** '2026-12-08' -> 'martes 8 de diciembre de 2026' */
function fechaLarga_(dia) {
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
                 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const p = dia.split('-').map(Number);
  const semana = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return dias[semana] + ' ' + p[2] + ' de ' + meses[p[1] - 1] + ' de ' + p[0];
}

// ===================================================================
// 4. LEER Y ESCRIBIR EN LA HOJA DE CÁLCULO
// ===================================================================

function hoja_(nombre) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre); }

/** Devuelve los renglones de una pestaña, sin el encabezado. */
function leerRenglones_(nombre) {
  const datos = hoja_(nombre).getDataRange().getValues();
  return datos.slice(1);
}

function agregarRenglones_(nombre, renglones) {
  const h = hoja_(nombre);
  h.getRange(h.getLastRow() + 1, 1, renglones.length, renglones[0].length).setValues(renglones);
}

function leerConfig_() {
  const c = {};
  leerRenglones_(H.config).forEach(function (r) { c[r[0]] = String(r[1]).trim(); });
  const hoyReal = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  const fechaPrueba = c['Fecha de prueba'];
  if (fechaPrueba && !/^\d{4}-\d{2}-\d{2}$/.test(fechaPrueba)) {
    throw new Error('En Config, "Fecha de prueba" debe escribirse como 2026-12-07 o quedar vacía');
  }
  return {
    horaCorte: leerHora_(c['Hora de corte'], 'Hora de corte'),
    horaProduccion: leerHora_(c['Hora de producción'], 'Hora de producción'),
    correoProduccion: c['Correo de producción'],
    correoReparto: c['Correo de reparto'],
    correoResponsable: c['Correo del responsable'],
    hoy: fechaPrueba || hoyReal
  };
}

/** Revisa que la hora esté escrita como 17:00 (o 9:30, que se completa a 09:30). */
function leerHora_(texto, nombre) {
  const h = String(texto).match(/^(\d{1,2}):(\d{2})$/);
  if (!h || +h[1] > 23 || +h[2] > 59) {
    throw new Error('En Config, "' + nombre + '" debe escribirse como 17:00');
  }
  return dosDigitos_(h[1]) + ':' + h[2];
}

function leerTiendas_() {
  return leerRenglones_(H.tiendas).filter(function (r) { return r[0] !== ''; }).map(function (r) {
    return { nombre: String(r[0]).trim(), direccion: r[1], ruta: String(r[2]), parada: Number(r[3]),
             correo: r[4], otrosNombres: r[5] };
  });
}

function leerPanes_() {
  return leerRenglones_(H.panes).filter(function (r) { return r[0] !== ''; }).map(function (r) {
    if (!esCantidadValida_(r[1])) {
      throw new Error('En Panes, "' + r[0] + '" necesita sus piezas por charola');
    }
    return { nombre: String(r[0]).trim(), porCharola: Number(r[1]), otrosNombres: r[2] };
  });
}

function leerPedidos_() {
  return leerRenglones_(H.pedidos).map(function (r, i) {
    return { renglon: i + 2, recibido: leerFechaHora_(r[0]), tienda: r[1], pan: r[2],
             cantidad: r[3], estadoAnterior: r[5],
             vacio: r.slice(0, 4).join('').trim() === '' };
  }).filter(function (p) { return !p.vacio; });
}

/** Escribe fecha de producción, estado y nota en las columnas E, F y G de Pedidos. */
function guardarEstados_(pedidos) {
  if (pedidos.length === 0) return;
  const h = hoja_(H.pedidos);
  const ultimo = pedidos[pedidos.length - 1].renglon;
  const salida = [];
  for (let i = 2; i <= ultimo; i++) salida.push(['', '', '']);
  pedidos.forEach(function (p) {
    salida[p.renglon - 2] = [p.fechaProduccion, p.estado, p.nota];
  });
  h.getRange(2, 5, salida.length, 3).setValues(salida);
}

function registrarProduccion_(fecha, resultado, incluidos, produccion) {
  const ahora = Utilities.formatDate(new Date(), ZONA, FORMATO);
  agregarRenglones_(H.producciones,
    [[fecha, ahora, resultado, incluidos.length, sumarPiezas_(produccion)]]);
}

/** true si la producción de esa fecha ya salió, o si ya falló 3 veces. */
function yaTermino_(fecha) {
  const suyas = leerRenglones_(H.producciones).filter(function (r) { return r[0] === fecha; });
  const terminada = suyas.some(function (r) { return r[2] === 'Terminada'; });
  return terminada || suyas.length >= MAX_INTENTOS;
}

// ===================================================================
// 5. DOCUMENTOS PDF (un Google Docs temporal que se exporta a PDF)
// ===================================================================

function crearPdfProduccion_(fecha, produccion) {
  const tabla = [['Pan', 'Piezas a producir', 'Piezas por charola', 'Charolas']];
  produccion.forEach(function (r) {
    tabla.push([r.pan, String(r.piezas), String(r.porCharola), String(r.charolas)]);
  });
  tabla.push(['TOTAL', String(sumarPiezas_(produccion)), '',
              String(produccion.reduce(function (t, r) { return t + r.charolas; }, 0))]);
  return crearPdf_('Hoja de produccion ' + fecha, 'Hoja de producción', fecha,
                   [{ subtitulo: 'Cantidad de cada pan', tabla: tabla }]);
}

function crearPdfRutas_(fecha, rutas) {
  const secciones = rutas.map(function (r) {
    const tabla = [['Parada', 'Tienda', 'Dirección', 'Pan que se entrega', 'Piezas']];
    r.paradas.forEach(function (p, i) {
      tabla.push([String(i + 1), p.tienda, p.direccion, listarPanes_(p.porPan), String(p.piezas)]);
    });
    tabla.push(['', 'CARGA TOTAL', '', '', String(sumarPiezas_(r.paradas))]);
    return { subtitulo: 'Ruta ' + r.ruta, tabla: tabla };
  });
  return crearPdf_('Ruta de reparto ' + fecha, 'Ruta de reparto', fecha, secciones);
}

function listarPanes_(porPan) {
  return Object.keys(porPan).map(function (pan) { return porPan[pan] + ' ' + pan; }).join('\n');
}

/** Única función que crea PDF: la usan la hoja de producción y la ruta. */
function crearPdf_(nombreArchivo, titulo, fecha, secciones) {
  const doc = DocumentApp.create(nombreArchivo);
  const cuerpo = doc.getBody();
  cuerpo.appendParagraph(titulo).setHeading(DocumentApp.ParagraphHeading.HEADING1);
  cuerpo.appendParagraph('Para el ' + fechaLarga_(fecha));
  secciones.forEach(function (s) {
    cuerpo.appendParagraph(s.subtitulo).setHeading(DocumentApp.ParagraphHeading.HEADING2);
    const tabla = cuerpo.appendTable(s.tabla);
    const encabezado = tabla.getRow(0);
    for (let i = 0; i < encabezado.getNumCells(); i++) {
      encabezado.getCell(i).setBackgroundColor('#F3D9A4').editAsText().setBold(true);
    }
  });
  doc.saveAndClose();
  const archivo = DriveApp.getFileById(doc.getId());
  const pdf = archivo.getAs('application/pdf').setName(nombreArchivo + '.pdf');
  archivo.setTrashed(true);                            // el Docs temporal ya no se necesita
  return pdf;
}

// ===================================================================
// 6. CORREOS
// ===================================================================

function enviarCorreos_(config, fecha, pedidos, produccion, rutas, pdfs) {
  const dia = fechaLarga_(fecha);
  if (pdfs.length > 0) {
    MailApp.sendEmail(config.correoProduccion, 'Hoja de producción: ' + dia,
      'Se adjunta lo que hay que producir para el ' + dia + '.', { attachments: [pdfs[0]] });
    MailApp.sendEmail(config.correoReparto, 'Ruta de reparto: ' + dia,
      'Se adjunta la ruta de reparto para el ' + dia + '.', { attachments: [pdfs[1]] });
  }
  MailApp.sendEmail(config.correoResponsable, 'Reporte de producción: ' + dia,
    redactarReporte_(config, fecha, pedidos, produccion, rutas), { attachments: pdfs });
}

function redactarReporte_(config, fecha, pedidos, produccion, rutas) {
  const conEstado = function (estado) {
    return pedidos.filter(function (p) { return p.estado === estado; });
  };
  const describir = function (p) {
    return '- Renglón ' + p.renglon + ': ' + p.tienda + ', ' + p.pan + ', ' + p.cantidad
      + (p.nota ? ' -> ' + p.nota : ' (recibido ' + p.recibido + ')');
  };
  const incluidos = conEstado('Incluido');
  // Un error de un día que ya pasó no se vuelve a reportar
  const errores = conEstado('Error').filter(function (p) {
    return p.fechaProduccion === '' || p.fechaProduccion >= fecha;
  });
  const noProducidos = conEstado('No producido').filter(function (p) {
    return p.estadoAnterior !== 'No producido';        // se avisa una sola vez
  });

  const lineas = ['Producción para el ' + fechaLarga_(fecha), ''];
  if (incluidos.length === 0) lineas.push('No hay pedidos para ese día. No se generaron PDF.');
  produccion.forEach(function (r) {
    lineas.push('- ' + r.pan + ': ' + r.piezas + ' piezas (' + r.charolas + ' charolas)');
  });
  lineas.push('', 'Renglones incluidos: ' + incluidos.length,
              'Piezas a producir: ' + sumarPiezas_(produccion));
  rutas.forEach(function (r) {
    lineas.push('Ruta ' + r.ruta + ': ' + r.paradas.length + ' paradas, '
      + sumarPiezas_(r.paradas) + ' piezas');
  });

  [['Llegaron después de las ' + config.horaCorte + ' y quedan para el día siguiente',
    conEstado('Programado')],
   ['Pedidos con error, no se produjeron', errores],
   ['Pedidos de un día que ya pasó y no se produjeron', noProducidos]
  ].forEach(function (grupo) {
    lineas.push('', grupo[0] + ': ' + grupo[1].length);
    grupo[1].forEach(function (p) { lineas.push(describir(p)); });
  });
  return lineas.join('\n');
}

/** Le avisa a la tienda que su pedido llegó y para qué día entra. */
function confirmarPedido_(nombreTienda, recibido, panesPedidos) {
  const tienda = crearBuscador_(leerTiendas_())(nombreTienda);
  if (!tienda || !tienda.correo) return;
  const config = leerConfig_();
  const fecha = fechaDeProduccion_(recibido, config.horaCorte);
  const tarde = recibido.substring(11) > config.horaCorte + ':00';
  const texto = panesPedidos === 0
    ? 'Tu formulario llegó sin cantidades. No se registró ningún pedido.'
    : 'Recibimos tu pedido (' + panesPedidos + ' tipos de pan) a las ' + recibido.substring(11, 16)
      + '. Se produce y entrega el ' + fechaLarga_(fecha) + '.'
      + (tarde ? ' Llegó después de las ' + config.horaCorte
        + ', por eso ya no entró a la producción de mañana.' : '');
  MailApp.sendEmail(tienda.correo, 'Pedido de ' + tienda.nombre, texto);
}

function avisarFalla_(config, fecha, error) {
  try {
    MailApp.sendEmail(config.correoResponsable, 'FALLÓ la producción del ' + fechaLarga_(fecha),
      'Error: ' + error.message + '\nSe intenta de nuevo en ' + CADA_MINUTOS
      + ' minutos, hasta ' + MAX_INTENTOS + ' veces.');
  } catch (e) {
    console.error('Tampoco se pudo avisar por correo: ' + e.message);
  }
}
