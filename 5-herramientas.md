# Misión 5. Las herramientas

## 1. Comparación de 3 opciones

Calificación del 1 al 5. Entre paréntesis, la calificación multiplicada por el peso.

| Criterio | Peso | A. Google Apps Script | B. Python con GitHub Actions | C. Make |
|---|---|---|---|---|
| Cumple la restricción del caso | 3 | 5 (15) | 5 (15) | 4 (12) |
| Corre en la nube, sin mi computadora encendida | 3 | 5 (15) | 5 (15) | 5 (15) |
| Tiene el disparador que necesito (hora y formulario) | 3 | 5 (15) | 3 (9) | 4 (12) |
| La sé usar o aprender en el tiempo del proyecto | 2 | 4 (8) | 3 (6) | 3 (6) |
| Es gratis o su versión de prueba alcanza | 1 | 5 (5) | 4 (4) | 3 (3) |
| Se puede exportar y guardar en el repositorio | 1 | 4 (4) | 5 (5) | 5 (5) |
| **Criterio propio:** la panadería puede cambiar tiendas, panes y horas sin tocar el código | 2 | 5 (10) | 3 (6) | 4 (8) |
| **Total ponderado** | | **72** | **60** | **61** |

**Elegida: A, Google Apps Script.**

- **Por qué no Python con GitHub Actions:** el catálogo la recomienda para este caso y cumple la restricción. Pero su horario puede retrasarse en horas de mucha carga, no recibe un formulario directamente y necesita claves guardadas en secretos para mandar correos y leer la hoja.
- **Por qué no Make:** el plan gratuito da 1,000 créditos al mes, cada paso gasta uno y su horario mínimo es cada 15 minutos. Sumar por pan y agrupar por ruta pide varios pasos por pedido.
- **Por qué Apps Script aunque el catálogo no la liste para el caso 25:** está en el catálogo validado, y hora, formulario, hoja, PDF y correo ya vienen incluidos sin instalar nada ni guardar contraseñas. Sus límites gratuitos alcanzan: 100 destinatarios de correo al día y 90 minutos al día de disparadores.

## 2. Ficha del stack

| Pieza | Tipo | Versión exacta | Qué hace en mi proyecto | Qué otra opción descarté y por qué |
|---|---|---|---|---|
| JavaScript | Lenguaje de programación | Motor V8 (`runtimeVersion` en `appsscript.json`) | Valida pedidos, aplica la hora de corte, suma y arma rutas | Python: necesita otro servidor y claves para usar Sheets y Gmail |
| Google Apps Script | Servicio o API | Servicio en línea sin número de versión | Ejecuta el código en la nube y tiene los disparadores | Make: gasta un crédito por paso y mínimo cada 15 min |
| Google Sheets | Servicio o API | Servicio en línea sin número de versión | Guarda pedidos, catálogos, configuración e historial | SQLite: la panadería no podría abrirlo ni corregirlo fácil |
| Google Forms | Servicio o API | Servicio en línea sin número de versión | Las tiendas mandan su pedido y queda la hora exacta | Correo libre: cada tienda escribiría distinto |
| Google Docs y Drive | Servicio o API | Servicio en línea sin número de versión | Arman un documento temporal y lo exportan a PDF | fpdf2: es de Python, agregaría otro lenguaje |
| Correo de Google (MailApp) | Servicio o API | Servicio en línea sin número de versión | Envía los PDF, el reporte y las confirmaciones | Telegram: hay que crear un bot y guardar su token |
| JSON | Formato de datos | El de `appsscript.json` | Fija la zona horaria y la versión del motor | Ninguna: es el formato que exige Apps Script |

No se usa ninguna librería externa ni framework.

## 3. Decisiones de diseño

| Decisión | Opciones | Elegí | Consecuencia |
|---|---|---|---|
| Cómo arrancar a las 18:00 | Disparador diario de Google; revisar el reloj cada 5 minutos | Revisar cada 5 minutos | El disparador diario cae en cualquier minuto dentro de la hora. Revisando cada 5 min arranca entre 18:00 y 18:05 y, si falla, se reintenta solo. A cambio, gasta un poco de la cuota diaria |
| Cómo guardar los pedidos | Un renglón por tienda con una columna por pan; un renglón por cada pan pedido | Un renglón por cada pan pedido | Agregar un pan nuevo no cambia la tabla y cada error se señala en su renglón. A cambio, la pestaña tiene más renglones |
| Qué hacer con un pedido con error | Detener todo; adivinar el dato; apartarlo y avisar | Apartarlo y avisar | Las demás tiendas reciben su pan. El responsable tiene que corregir el renglón para que entre |
