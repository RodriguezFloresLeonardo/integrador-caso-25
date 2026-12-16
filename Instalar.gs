/**
 * INSTALACIÓN. Se ejecuta UNA sola vez: crea las pestañas, el formulario
 * y los disparadores. Después de esto el proceso corre solo.
 */

/** Pone el menú "Panadería" en la hoja de cálculo cuando se abre. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Panadería')
    .addItem('Actualizar formulario', 'actualizarFormulario')
    .addItem('Cargar pedidos de prueba', 'cargarPedidosDePrueba')
    .addToUi();
}

function instalar() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  libro.setSpreadsheetTimeZone(ZONA);
  libro.setSpreadsheetLocale('es_MX');
  const correo = Session.getEffectiveUser().getEmail();   // al inicio todo llega a tu correo

  crearPestana_(libro, H.config, ['Dato', 'Valor', 'Para qué sirve'], [
    ['Hora de corte', '17:00', 'Pedidos recibidos después de esta hora pasan al día siguiente'],
    ['Hora de producción', '18:00', 'A esta hora se calcula la producción de mañana'],
    ['Correo de producción', correo, 'Recibe la hoja de producción'],
    ['Correo de reparto', correo, 'Recibe la ruta de reparto'],
    ['Correo del responsable', correo, 'Recibe el reporte con los errores'],
    ['Fecha de prueba', '', 'Vacía = hoy. Solo para pruebas, por ejemplo 2026-12-07']
  ], 'B:B');

  crearPestana_(libro, H.tiendas,
    ['Tienda', 'Dirección', 'Ruta', 'Parada', 'Correo', 'Otros nombres (separados por coma)'], [
    ['Abarrotes Lupita', 'Calle Hidalgo 120', 'Centro', 1, correo, 'Lupita'],
    ['Tienda El Sol', 'Av. Juárez 45', 'Centro', 2, correo, 'El Sol'],
    ['Cafetería Aroma', 'Calle Morelos 310', 'Centro', 3, correo, 'Aroma'],
    ['Súper La Esquina', 'Blvd. Norte 800', 'Norte', 1, correo, 'La Esquina'],
    ['Miscelánea Rosy', 'Calle Pino 22', 'Norte', 2, correo, 'Rosy']
  ]);

  crearPestana_(libro, H.panes,
    ['Pan', 'Piezas por charola', 'Otros nombres (separados por coma)'], [
    ['Bolillo', 30, 'Bolillos, Pan francés'],
    ['Telera', 24, 'Teleras'],
    ['Concha', 20, 'Conchas'],
    ['Cuerno', 24, 'Cuernos, Cuernito'],
    ['Pan de caja', 8, 'Pan de molde']
  ]);

  crearPestana_(libro, H.pedidos,
    ['Recibido', 'Tienda', 'Pan', 'Cantidad', 'Fecha de producción', 'Estado', 'Nota'], [], 'E:E');
  hoja_(H.pedidos).getRange('A2:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');

  crearPestana_(libro, H.producciones,
    ['Fecha de producción', 'Se ejecutó', 'Resultado', 'Renglones incluidos', 'Piezas'], [], 'A:B');

  actualizarFormulario();
  crearDisparadores_();
  console.log('Instalación terminada. Formulario para las tiendas: '
    + FormApp.openById(idFormulario_()).getPublishedUrl());
}

/** Crea una pestaña solo si no existe, para no borrar datos si se instala otra vez. */
function crearPestana_(libro, nombre, encabezados, renglones, columnasDeTexto) {
  if (libro.getSheetByName(nombre)) return;
  const h = libro.insertSheet(nombre);
  // Formato de texto: así Sheets no convierte "17:00" ni "2026-12-07" en otra cosa
  if (columnasDeTexto) h.getRange(columnasDeTexto).setNumberFormat('@');
  h.getRange(1, 1, 1, encabezados.length).setValues([encabezados])
    .setFontWeight('bold').setBackground('#F3D9A4');
  h.setFrozenRows(1);
  if (renglones.length > 0) agregarRenglones_(nombre, renglones);
  h.autoResizeColumns(1, encabezados.length);
}

function idFormulario_() {
  return PropertiesService.getScriptProperties().getProperty('FORMULARIO');
}

/** Vuelve a escribir las preguntas con las tiendas y panes que estén en el catálogo. */
function actualizarFormulario() {
  let form;
  if (idFormulario_()) {
    form = FormApp.openById(idFormulario_());
  } else {
    form = FormApp.create('Pedido de pan', true);         // true = publicado
    PropertiesService.getScriptProperties().setProperty('FORMULARIO', form.getId());
  }
  form.getItems().forEach(function (pregunta) { form.deleteItem(pregunta); });

  form.setDescription('Pedidos hasta las ' + leerConfig_().horaCorte
    + ' entran a la producción de mañana. Después de esa hora, a la del día siguiente.');
  form.addListItem().setTitle('Tienda').setRequired(true)
    .setChoiceValues(leerTiendas_().map(function (t) { return t.nombre; }));
  const soloEnteros = FormApp.createTextValidation()
    .setHelpText('Escribe un número entero').requireWholeNumber().build();
  leerPanes_().forEach(function (pan) {
    form.addTextItem().setTitle(pan.nombre).setHelpText('¿Cuántas piezas? Vacío si no quieres.')
      .setValidation(soloEnteros);
  });
}

/** Borra los disparadores viejos y crea los dos que usa el proceso. */
function crearDisparadores_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('alRecibirPedido').forForm(idFormulario_()).onFormSubmit().create();
  ScriptApp.newTrigger('revisarReloj').timeBased().everyMinutes(CADA_MINUTOS).create();
}
