const YOYE_PENDING_TOPIC = 'Pendiente — todavía no hay una fuente verificada para este tema en la biblioteca del campo. No usar como recomendación hasta incorporar el respaldo.';
const YOYE_PENDING_TOPICS = ['Descripción', 'Clima y suelo', 'Kc', 'Plagas', 'Enfermedades', 'Variedades y portainjertos', 'Deficiencias', 'Recomendaciones', 'Fuentes'];

globalThis.YOYE_TECHNICAL_FALLBACK = {
  cerezo: {
    Fenología: 'Reposo invernal → yema hinchada → punta verde → botón blanco → floración → cuaja → crecimiento de fruto → envero → cosecha → postcosecha. Registrar el estado observado por variedad; no manejar Lapins, Santina, Brooks u otras variedades solo por calendario.',
    'Nutrición y fertilización': 'Ajustar el programa con análisis de suelo, agua y tejido. Fraccionar nitrógeno desde brotación y moderarlo al final; ajustar fósforo al desarrollo radicular; aumentar la importancia de potasio durante crecimiento y maduración. Calcio, boro y zinc se corrigen según análisis, calidad de fruta y condición floral.',
    Riego: 'Calcular la demanda con ETo × Kc y contrastarla con precipitación real, calicata y sondas. En suelos arenosos usar pulsos más cortos y frecuentes; comprobar humedad a 30, 60 y 90 cm y evitar saturación del cuello.',
    Diagnóstico: 'Cruzar síntomas con distribución en el cuartel, raíces, humedad, CE y análisis. Hojas acucharadas o decaimiento no confirman por sí solos una carencia.',
    'Poda y carga': 'Equilibrar madera frutal, iluminación y renovación. Ajustar carga según vigor, variedad, calibre objetivo y condición del huerto.'
  },
  ciruelo: {
    Fenología: 'Separar ciruelo japonés y europeo: reposo → hinchamiento → floración → cuaja → crecimiento → endurecimiento de carozo → envero → cosecha → postcosecha. No extrapolar fechas entre tipos o variedades.',
    'Nutrición y fertilización': 'Basar dosis en análisis y rendimiento esperado. N acompaña brotación y crecimiento; K gana importancia durante llenado y maduración; Ca, B y Zn se corrigen solo con diagnóstico. Fraccionar aplicaciones por fertirriego y vigilar CE.',
    Riego: 'Combinar balance ETc con sondas a 30/60/90 cm. Evitar déficit fuerte en cuaja y crecimiento de fruto; ajustar frecuencia a textura, profundidad efectiva y distribución radicular.',
    Diagnóstico: 'Registrar porcentaje de yemas, flores o frutos y comparar dentro del mismo tipo. Revisar raíces, uniformidad, salinidad y carga antes de atribuir síntomas a una carencia.',
    'Poda y carga': 'Mantener entrada de luz y renovar madera productiva. El raleo considera cuaja, calibre objetivo, vigor y capacidad hídrica.'
  },
  nogal: {
    Fenología: 'Reposo → brotación → floración masculina y femenina → cuaja → crecimiento → llenado de nuez → apertura de pelón → cosecha → postcosecha. En Chandler seguir sincronía floral y vigor.',
    'Nutrición y fertilización': 'Programar N en fracciones desde brotación, moderándolo al final; K sostiene llenado y calidad; P se ajusta por análisis; Zn y B son focos frecuentes de diagnóstico. Confirmar con tejido foliar.',
    Riego: 'Mantener humedad estable durante expansión foliar y llenado. Usar ETo/Kc, caudal real y sondas; evitar anegamiento y déficit prolongado.',
    Diagnóstico: 'Inspeccionar copa, distribución del daño, raíces y cuello. Diferenciar estrés hídrico, salinidad, infiltración y enfermedades antes de aumentar fertilización.',
    'Poda y manejo': 'Favorecer estructura, iluminación y renovación sin estimular exceso de vigor. Ajustar poda a edad y condición del cuartel.'
  },
  naranjo: {
    Fenología: 'Brotación vegetativa → inducción y floración → cuaja → caída fisiológica → crecimiento → cambio de color → maduración y cosecha. Pueden coexistir brotes y frutos en distintas etapas.',
    'Nutrición y fertilización': 'Fraccionar N y K durante el ciclo; ajustar P, Ca y Mg mediante análisis. Vigilar Fe, Zn, Mn y B en suelos de pH alto, confirmando antes de aplicar.',
    Riego: 'Evitar oscilaciones bruscas durante floración, cuaja y crecimiento. Calcular ETc y contrastarla con sondas, profundidad radicular, calidad de agua y CE.',
    Diagnóstico: 'Distinguir clorosis por patrón, edad de la hoja y distribución. Revisar pH, bicarbonatos, raíces y drenaje.',
    'Poda y sanidad': 'Mantener aireación, retirar madera dañada y controlar chupones sin exponer en exceso la fruta. Registrar focos y severidad.'
  },
  duraznero: {
    Fenología: 'Reposo → yema hinchada → botón rosado → floración → cuaja → crecimiento I → endurecimiento de carozo → crecimiento II → envero → cosecha → postcosecha. Registrar por variedad.',
    'Nutrición y fertilización': 'Ajustar N al vigor y carga; K gana importancia en llenado; Ca, B y Zn se manejan con análisis y objetivo de calidad. Evitar exceso de N cercano a cosecha.',
    Riego: 'Priorizar estabilidad en cuaja y crecimiento final. Usar ETc, precipitación real y sondas; cualquier riego deficitario debe definirse por variedad, etapa y objetivo.',
    Diagnóstico: 'Comparar síntomas entre sectores, revisar raíces, goteros, presión y CE. Confirmar con análisis foliar y considerar carga o asfixia radicular.',
    'Poda y raleo': 'Renovar madera de un año, mantener iluminación y ajustar carga temprano para calibre y uniformidad.'
  },
  nectarino: {
    Fenología: 'Reposo → hinchamiento → botón rosado → floración → cuaja → crecimiento → endurecimiento de carozo → crecimiento final → envero → cosecha → postcosecha. Las fechas cambian ampliamente por variedad.',
    'Nutrición y fertilización': 'Fraccionar N según vigor y carga; K acompaña crecimiento y azúcares; Ca, B y Zn se ajustan con diagnóstico. Controlar CE y evitar fertilización tardía que afecte firmeza.',
    Riego: 'Evitar déficit en división celular y crecimiento final. Contrastar ETc con humedad a distintas profundidades y uniformidad; en texturas livianas usar pulsos dentro de la zona radicular.',
    Diagnóstico: 'Revisar distribución de síntomas, hojas nuevas y viejas, raíces, presión y caudal. No confundir estrés hídrico o salinidad con falta de nutrientes.',
    'Poda y raleo': 'Conservar madera productiva joven, luz interior y carga acorde al vigor. El raleo temprano favorece calibre.'
  }
};

Object.values(globalThis.YOYE_TECHNICAL_FALLBACK).forEach(topics => {
  YOYE_PENDING_TOPICS.forEach(topic => { if (!(topic in topics)) topics[topic] = YOYE_PENDING_TOPIC; });
});
