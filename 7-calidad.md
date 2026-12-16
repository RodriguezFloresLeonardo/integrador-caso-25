# Misión 7. Calidad

## Indicadores

| Indicador | Antes (a mano) | Después (automatizado) | Cómo se midió |
|---|---|---|---|
| Tiempo por operación | `medir` | `medir` | Cronómetro, con los 5 pedidos de abajo. Cronometró: `nombre` |
| Errores en los resultados | `contar` | `contar` | Se comparó cada total con el resultado correcto |
| Propio del caso: pedidos puestos en el día equivocado | `contar` | `contar` | Se revisó la fecha de producción de cada pedido |

**Pedidos para la medición.** A mano hay que entregar: fecha de producción de cada pedido, total por pan y lista de entrega por tienda.

| Recibido hoy a las | Tienda | Pan | Cantidad |
|---|---|---|---|
| 09:00 | Abarrotes Lupita | Bolillo | 85 |
| 11:30 | Tienda El Sol | Concha | 37 |
| 15:40 | Cafetería Aroma | Bolillo | 46 |
| 17:00 | Súper La Esquina | Telera | 58 |
| 17:20 | Miscelánea Rosy | Concha | 24 |

Resultado correcto para mañana: Bolillo 131, Concha 37 y Telera 58, en total 226 piezas. El pedido de las 17:20 queda para el día siguiente.

## Pruebas

| Prueba | Requisito | Datos de entrada | Esperado | Obtenido | Pasa |
|---|---|---|---|---|---|
| P1 | RF1 | 3 formularios enviados | Los pedidos en la pestaña y 3 correos de confirmación | | |
| P2 | RF2 | Renglones de las 17:00:00 y 17:01:00 | El primero «Incluido»; el segundo «Programado» | | |
| P3 | RF3 | Hora de producción en 18:00, nadie toca nada | «Terminada» en Producciones entre 18:00 y 18:06 | | |
| P4 | RF4 | Los 12 renglones de prueba | Bolillo 200, Telera 60, Concha 45 | | |
| P5 | RF5 | Los 12 renglones de prueba | PDF con total de 305 piezas y 13 charolas | | |
| P6 | RF6 | Los 12 renglones de prueba | PDF con Centro (3 paradas, 195) y Norte (2 paradas, 110) | | |
| P7 | RF7 | 5 renglones con error | Los 5 en «Error» con su motivo y los PDF generados | | |
| P8 | RF8 | Los 12 renglones de prueba | Reporte con 5 incluidos, 2 para el día siguiente y 5 errores | | |
| P9 | RNF1 | Computadora apagada a las 18:00 | El reporte llega al correo | | |
| P10 | RNF2 | Esperar 30 minutos después de las 18:00 | Un solo renglón «Terminada» para esa fecha | | |
| P11 | RNF3 | Hora de corte en 16:00 y un pedido de las 16:30 | Queda para el día siguiente | | |

## Revisión de código

Revisó: `nombre de quien revisó, de otro equipo`

| Revisión | Sí / No | Dónde (archivo y línea) | Commit de la corrección |
|---|---|---|---|
| Hay lógica repetida en dos o más lugares | | | |
| Hay archivos o código que no se usan | | | |
| Las versiones del archivo coinciden con la ficha del stack | | | |
| Hay páginas web, HTML o archivos de interfaz que el proyecto no pide | | | |
| Hay contraseñas o datos fijos escritos dentro del código | | | |
