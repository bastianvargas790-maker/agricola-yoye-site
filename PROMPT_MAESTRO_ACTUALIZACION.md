# Prompt maestro — actualización oficial Agrícola Yoye

Actualizar la aplicación móvil aprobada **Agrícola Yoye** como una sola aplicación funcional, conservando Supabase, autenticación privada, PWA instalable y registro de riego sin internet con sincronización posterior. No crear una maqueta paralela ni reemplazar datos reales por ejemplos.

## 1. Inicio y navegación operacional

- Mantener la superficie total en hectáreas calculada exclusivamente desde la base oficial de cuarteles.
- Convertir la tarjeta “Superficie registrada” en acceso al mapa KMZ completo. El mapa será solo referencia visual: no seleccionar cuarteles, no calcular superficies, no corregir registros y no usar polígonos como fuente oficial. Hasta recibir el KMZ corregido, mostrar la vista preparada con estado “archivo pendiente”.
- Añadir dos KPI nativos: **Campo descolado (%)** y **Ácido aplicado (%)**.
- Calcular ambos porcentajes exclusivamente desde las bases reales conectadas de Google Sheets; no inventar valores ni completar vacíos como cero.
- Al tocar “Campo descolado”, abrir el dashboard nativo de Descole. Al tocar “Ácido aplicado”, abrir el dashboard nativo de Ácido peracético.
- Añadir **Aforo Rinconada** como acceso directo al dashboard nativo de Aforo, sin presentar un porcentaje general no respaldado.
- “Ver cuarteles” debe abrir inmediatamente la base real de cuarteles, sin pantalla intermedia.

## 2. Dashboards nativos de Ácido, Descole y Aforo

- Eliminar por completo la proyección de Excel/Google Sheets mediante `iframe`, vista previa de Drive o ventana incrustada.
- Los documentos seguirán siendo la fuente oficial editable; la aplicación leerá los rangos necesarios y creará sus propios widgets, indicadores, filtros y gráficos.
- Conectar mediante un endpoint seguro de Google Sheets API o Apps Script. Permitir una fuente publicada compatible solo si no expone información sensible.
- Actualizar al abrir, al pulsar “Actualizar datos” y al recuperar conexión.
- Guardar en el dispositivo la última respuesta válida para consulta sin internet, mostrando fecha/hora y “Datos guardados — sin conexión”.
- Si la fuente no está autorizada, cambian los encabezados o faltan columnas, mostrar un error comprensible y valores “—”; nunca presentar resultados incorrectos.
- Diseño coherente con “Resumen del campo”: fondo crema, verde oscuro, tarjetas claras, bordes suaves, unidades visibles, alto contraste, sin desplazamiento horizontal y optimización inicial para 390 px.

### Ácido peracético

Mostrar, según columnas reales: superficie total/aplicada/pendiente, porcentaje de avance, litros requeridos/aplicados/pendientes, bidones de 20 L, avance por caseta/equipo/cuartel y estados. Filtros por caseta, equipo, cuartel y estado. Paleta: verde completado, ámbar pendiente, rojo suave alerta, gris no aplica.

### Descole

Mostrar: cuarteles y superficie descolada/pendiente/no aplica, porcentaje global, avance por caseta/equipo/cuartel, fechas y observaciones. Filtros por caseta, equipo, cuartel, estado y fecha. Paleta: verde oliva completado, ámbar pendiente, terracota atraso, gris no aplica.

### Aforo Rinconada

Mostrar: caudal medido y esperado si existe, desviación, promedios, resultados por caseta/equipo/cuartel/sector/válvula, fecha del último aforo y clasificación según rangos registrados. Paleta: azul medición, verde dentro de rango, ámbar desviación moderada, rojo suave crítica, gris sin medición.

## 3. Fichas técnicas de cultivos

- “Ver cultivos” y cada tarjeta fotográfica deben abrir únicamente una ficha agronómica de consulta; no mostrar formularios de riego, edición de cuarteles ni herramientas administrativas.
- Recuperar el contenido técnico real existente para Cerezo, Ciruelo, Nogal, Naranjo, Duraznero y Nectarino.
- Organizar la información disponible en una portada visual y una ficha con índice/temas: descripción, clima y suelo, fenología, nutrición, riego, Kc, poda/carga, plagas, enfermedades, variedades/portainjertos, deficiencias, recomendaciones y fuentes.
- Si un tema no tiene contenido respaldado, indicarlo como pendiente; no inventarlo.
- Mantener fotografías reales difuminadas, capa oscura, nombre común/científico y acentos: cerezo burdeos, ciruelo morado, nogal oliva, naranjo ámbar, duraznero terracota y nectarino coral.
- Conservar las fichas esenciales disponibles sin conexión.

## 4. Identidad visual

- Sustituir el logo rosado por una marca verde oscuro, profesional y legible, con la palabra **Yoye**, “Agrícola” secundario y un símbolo simple de frutas/hojas.
- Preparar logo horizontal, icono simplificado, Apple Touch Icon y recursos PWA 192×192 y 512×512.
- Mejorar los accesos de Inicio con iconos coherentes y acentos discretos, conservando el diseño aprobado, el menú inferior y la lectura bajo luz solar.

## 5. Reglas de datos, seguridad y calidad

- Supabase sigue siendo la base oficial de cuarteles, perfiles, sondas y riegos. Google Sheets sigue siendo la fuente oficial de Ácido, Descole y Aforo.
- No exponer claves privadas, `service_role`, credenciales de Google ni contraseñas en el frontend.
- Mantener escritura offline de riegos en IndexedDB, prevención de duplicados y sincronización posterior sin sobrescribir registros.
- Mostrar carga, sin datos, sin conexión, última actualización y error en cada módulo.
- Mantener Grafana como acceso seguro externo mientras su servidor bloquee contenido embebido.
- Validar instalación PWA, navegación táctil, accesibilidad, adaptación a 390 px, funcionamiento offline y compilación antes de publicar.

## Resultado final

Una sola aplicación oficial con Inicio operacional, cuarteles, riego, dashboard hídrico, fichas técnicas, mapa KMZ visual preparado, dashboards nativos de Ácido/Descole/Aforo, acceso a Grafana, logo verde Yoye y sincronización offline. Los Excel nunca se muestran: solo alimentan los cálculos y visualizaciones propias.
