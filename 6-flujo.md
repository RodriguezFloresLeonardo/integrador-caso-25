# Misión 6. El flujo

```mermaid
flowchart TD
  A[/"Una tienda envía el formulario"/] --> B["1. Guardar pedido con su hora y confirmar a la tienda"]
  B --> P[("Pestaña Pedidos")]

  R[/"El reloj de Google revisa cada 5 minutos"/] --> C{"2. ¿Ya son las 18:00 y falta la producción de mañana?"}
  C -- No --> Z(["No hace nada"])
  C -- Sí --> D["3. Leer y validar pedidos"]
  P --> D
  D --> E{"¿Tienda, pan, cantidad y fecha correctos?"}
  E -- No --> F["Estado Error, con su motivo"]
  E -- Sí --> G{"4. ¿Llegó después de las 17:00?"}
  G -- "Sí, hoy" --> I["Estado Programado: entra a la producción del día siguiente"]
  G -- "No, o llegó ayer después de las 17:00" --> J["Estado Incluido: entra a la producción de mañana"]
  J --> K["5. Sumar piezas y charolas por pan"]
  K --> L["6. Armar rutas con las paradas en orden"]
  L --> M["7. Generar los 2 PDF"]
  M --> N["8. Enviar hoja a producción, ruta a reparto y reporte al responsable"]
  F --> N
  I --> N
  N --> O["9. Registrar resultado en Producciones"]
```

## Qué pedidos entran a la producción de mañana

Los que llegaron entre **ayer después de las 17:00** y **hoy a las 17:00 en punto**.

| Llega el lunes a las… | Se produce para el… |
|---|---|
| 16:59 | martes |
| 17:00 | martes |
| 17:01 | miércoles |

## Archivos de la carpeta `/flujo`

| Archivo | Qué contiene |
|---|---|
| `Codigo.gs` | El proceso completo: disparadores, cálculo, PDF y correos |
| `Instalar.gs` | Crea las pestañas, el formulario y los disparadores |
| `Pruebas.gs` | Carga 12 renglones inventados, 5 de ellos con errores |
| `appsscript.json` | Zona horaria y versión del motor (V8) |

## Si algo falla

- Si falla un paso, se registra en Producciones, se avisa al responsable y se intenta de nuevo, hasta 3 veces.
- Si no hay pedidos, el responsable recibe un reporte que lo dice.
- Si un pedido trae error, se aparta y los demás siguen.
