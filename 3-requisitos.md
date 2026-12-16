# Misión 3. Requisitos

## Funcionales

| ID | Requisito | Se cumple si… | Prioridad |
|---|---|---|---|
| RF1 | El sistema guarda cada pedido que una tienda envía por el formulario y le confirma por correo para qué día entra | Con 3 formularios enviados, aparecen los 3 pedidos en la pestaña Pedidos y la tienda recibe 3 correos | Debe |
| RF2 | **(Restricción)** Un pedido recibido después de las 17:00 no entra a la producción de mañana, sino a la del día siguiente | Un pedido de las 17:00:00 queda para mañana y uno de las 17:01:00 queda para pasado mañana | Debe |
| RF3 | El proceso arranca solo a las 18:00, sin que nadie lo toque | Entre las 18:00 y las 18:06 aparece un renglón «Terminada» en Producciones | Debe |
| RF4 | El sistema suma las piezas que se producen de cada pan, aunque el nombre venga escrito de otra forma | Con los 12 renglones de prueba da Bolillo 200, Telera 60 y Concha 45 | Debe |
| RF5 | El sistema genera la hoja de producción en PDF y la envía a producción | Llega un PDF con piezas y charolas por pan; su total es 305 con los datos de prueba | Debe |
| RF6 | El sistema genera la ruta de reparto en PDF, con las paradas en orden y lo que se entrega en cada una | Llega un PDF con 2 rutas y 5 paradas; las cargas suman 305, igual que la producción | Debe |
| RF7 | El sistema aparta los pedidos con error y sigue trabajando con los correctos | Con 5 renglones con error, los 5 quedan en estado «Error» con su motivo y los PDF se generan | Debe |
| RF8 | El responsable recibe un reporte con totales, pedidos que quedaron para otro día y errores | El correo muestra 5 renglones incluidos, 2 para el día siguiente y 5 con error | Debe |

## No funcionales

| ID | Requisito | Se cumple si… | Prioridad |
|---|---|---|---|
| RNF1 | Disponibilidad: corre en la nube | Con la computadora apagada, el reporte de las 18:00 llega igual | Debe |
| RNF2 | Confiabilidad: no repite una producción ya enviada y, si algo falla, lo intenta de nuevo | Media hora después de las 18:00 solo hay un renglón «Terminada» para esa fecha | Debe |
| RNF3 | Facilidad de cambio: horas, correos, tiendas y panes se cambian sin tocar el código | Se cambia la hora de corte a 16:00 en Config y un pedido de las 16:30 pasa al día siguiente | Debería |
