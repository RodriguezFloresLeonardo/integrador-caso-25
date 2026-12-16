/**
 * DATOS DE PRUEBA (inventados). Agrega 12 renglones a Pedidos, 5 de ellos con errores.
 * Usa la "Fecha de prueba" de Config o, si está vacía, el día de hoy.
 *
 * Resultado correcto: Bolillo 200, Telera 60, Concha 45 = 305 piezas.
 */
function cargarPedidosDePrueba() {
  const hoy = leerConfig_().hoy;
  const ayer = sumarDias_(hoy, -1);
  const f = function (dia, hora) { return aDate_(dia + ' ' + hora); };

  agregarRenglones_(H.pedidos, [
    [f(ayer, '17:30:00'), 'Abarrotes Lupita', 'Bolillo', 50, '', '', ''],    // ayer tarde: entra
    [f(hoy, '09:15:00'), 'Tienda El Sol', 'Bolillo', 100, '', '', ''],       // entra
    [f(hoy, '10:00:00'), 'súper la esquina', 'BOLILLOS', 50, '', '', ''],    // otro nombre: entra
    [f(hoy, '11:20:00'), 'Cafetería Aroma', 'Concha', 45, '', '', ''],       // entra
    [f(hoy, '17:00:00'), 'Miscelánea Rosy', 'Telera', 60, '', '', ''],       // justo al corte: entra
    [f(hoy, '17:01:00'), 'Tienda El Sol', 'Cuerno', 40, '', '', ''],         // tarde: día siguiente
    [f(hoy, '17:45:00'), 'Abarrotes Lupita', 'Concha', 30, '', '', ''],      // tarde: día siguiente
    [f(hoy, '12:00:00'), 'Tienda Fantasma', 'Bolillo', 20, '', '', ''],      // error: tienda
    [f(hoy, '12:05:00'), 'Tienda El Sol', 'Pizza', 10, '', '', ''],          // error: pan
    [f(hoy, '12:10:00'), 'Cafetería Aroma', 'Telera', -5, '', '', ''],       // error: cantidad
    ['sin fecha', 'Miscelánea Rosy', 'Concha', 15, '', '', ''],              // error: fecha
    [f(hoy, '09:15:00'), 'Tienda El Sol', 'Bolillo', 100, '', '', '']        // error: repetido
  ]);
}
