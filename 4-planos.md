# Misión 4. Los planos

## Casos de uso

```mermaid
flowchart LR
  tienda([Tienda])
  reloj([Reloj de Google])
  prod([Encargado de producción])
  rep([Repartidor])
  resp([Responsable])

  subgraph sistema [Sistema de producción diaria]
    CU1(CU1 Registrar pedido)
    CU2(CU2 Asignar fecha de producción)
    CU3(CU3 Iniciar producción a las 18:00)
    CU4(CU4 Validar pedidos)
    CU5(CU5 Calcular producción)
    CU6(CU6 Enviar hoja de producción)
    CU7(CU7 Enviar ruta de reparto)
    CU8(CU8 Enviar reporte)
  end

  tienda --> CU1
  reloj --> CU3
  CU1 -. incluye .-> CU2
  CU3 -. incluye .-> CU4
  CU4 -. incluye .-> CU2
  CU3 -. incluye .-> CU5
  CU3 -. incluye .-> CU6
  CU3 -. incluye .-> CU7
  CU3 -. incluye .-> CU8
  CU6 --> prod
  CU7 --> rep
  CU8 --> resp
```

El reloj es un actor porque es quien dispara el proceso: ninguna persona lo inicia.

## Clases

```mermaid
classDiagram
  class Configuracion {
    horaCorte
    horaProduccion
    correoProduccion
    correoReparto
    correoResponsable
    hoy
    leerConfig()
  }
  class Tienda {
    nombre
    direccion
    ruta
    parada
    correo
    otrosNombres
    leerTiendas()
  }
  class Pan {
    nombre
    porCharola
    otrosNombres
    leerPanes()
  }
  class Pedido {
    recibido
    tienda
    pan
    cantidad
    fechaProduccion
    estado
    nota
    fechaDeProduccion()
    clasificarPedidos()
    guardarEstados()
  }
  class HojaProduccion {
    fecha
    piezasPorPan
    charolas
    calcularProduccion()
    crearPdfProduccion()
  }
  class RutaReparto {
    ruta
    paradas
    cargaTotal
    armarRutas()
    crearPdfRutas()
  }
  class Reporte {
    incluidos
    programados
    errores
    redactarReporte()
    enviarCorreos()
  }
  class Produccion {
    fecha
    resultado
    piezas
    revisarReloj()
    ejecutarProduccion()
    registrarProduccion()
  }
  Tienda "1" --> "*" Pedido : hace
  Pan "1" --> "*" Pedido : se pide en
  Configuracion ..> Pedido : hora de corte
  Configuracion ..> Produccion : hora de inicio
  Produccion "1" o-- "*" Pedido : junta
  Produccion "1" *-- "1" HojaProduccion
  Produccion "1" *-- "1..*" RutaReparto
  Produccion "1" *-- "1" Reporte
```

En el código no se usó `class`. Cada clase del diagrama es una pestaña de la hoja o un grupo de datos, y cada método es una función con ese mismo nombre en `flujo/Codigo.gs`. En el código casi todas terminan en `_`, que en Apps Script significa «función interna».

## Trazabilidad

| Requisito | Caso de uso | Clase | Paso del flujo |
|---|---|---|---|
| RF1 | CU1 Registrar pedido | Pedido, Tienda | 1. Guardar pedido y confirmar |
| RF2 | CU2 Asignar fecha de producción | Pedido, Configuracion | 4. Aplicar la hora de corte |
| RF3 | CU3 Iniciar producción | Produccion, Configuracion | 2. Revisar el reloj |
| RF4 | CU5 Calcular producción | HojaProduccion, Pan | 5. Sumar piezas por pan |
| RF5 | CU6 Enviar hoja de producción | HojaProduccion | 7. Generar PDF y 8. Enviar correos |
| RF6 | CU7 Enviar ruta de reparto | RutaReparto, Tienda | 6. Armar rutas, 7. Generar PDF y 8. Enviar correos |
| RF7 | CU4 Validar pedidos | Pedido, Tienda, Pan | 3. Validar pedidos |
| RF8 | CU8 Enviar reporte | Reporte | 8. Enviar correos |
| RNF1 | CU3 Iniciar producción | Produccion | 2. Revisar el reloj |
| RNF2 | CU3 Iniciar producción | Produccion | 2. Revisar el reloj y 9. Registrar resultado |
| RNF3 | CU2, CU3 y CU4 | Configuracion, Tienda, Pan | 2, 3 y 4 |
