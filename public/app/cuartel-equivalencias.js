(() => {
  // Catálogo de equivalencias entre los códigos de cuartel de DB_Aforos
  // (planilla de Aforo Rinconada) y Registro Aplicaciones (Ácido/Descole).
  // Decisión confirmada por Bastián Vargas el 23-08-2026:
  //  - "1" (C-1) e "Isla" se miden por separado en Aforo porque su
  //    coeficiente de uniformidad se evalúa de forma independiente, aunque
  //    el riego/caudal de esa agua pertenezca administrativamente a otro
  //    sector. No se fusionan con nada.
  //  - "20"+"18" y "30"+"32" SÍ son un único sector de riego cada par, y se
  //    fusionan al código combinado que ya usa Descole/Ácido.
  //  - "34", "29" y "39" se mantienen divididos tal como los registra
  //    Descole/Ácido (34-1/34-2/34-3, 29 + "29 nuevo", 39 + "39 nuevo"); no
  //    se fusionan de vuelta a un solo código.
  const FUSIONES = { '20': '20-18', '18': '20-18', '30': '30-32', '32': '30-32' };
  // Mismo cuartel, variantes de formato encontradas entre planillas.
  const FORMATOS = { '40 a': '40-A', '40a': '40-A', '40b': '40-B' };

  function canonicalCuartel(rawCode) {
    if (rawCode === null || rawCode === undefined) return null;
    const trimmed = String(rawCode).trim();
    if (!trimmed) return null;
    const key = trimmed.toLowerCase().replace(/\s+/g, ' ');
    if (FORMATOS[key]) return FORMATOS[key];
    if (FUSIONES[trimmed]) return FUSIONES[trimmed];
    return trimmed;
  }

  globalThis.YOYE_CUARTEL_EQUIVALENCIAS = { fusiones: FUSIONES, formatos: FORMATOS };
  globalThis.YOYE_CANONICAL_CUARTEL = canonicalCuartel;
})();
