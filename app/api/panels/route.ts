const SOURCES = {
  acid: "https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/gviz/tq?sheet=Registro%20Aplicaciones&range=A5%3AU1000&headers=1&tqx=out%3Ajson",
  descole: "https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/gviz/tq?sheet=Registro%20Aplicaciones&range=A5%3AU1000&headers=1&tqx=out%3Ajson",
  aforo: "https://docs.google.com/spreadsheets/d/1LvjVudRJOVSvECWLiUp8txZfB9aNLGvk-zWd5MY9o7A/gviz/tq?sheet=DB_Aforos&range=A1%3ACC1000&headers=1&tqx=out%3Ajson",
} as const;

type PanelKey = keyof typeof SOURCES;

function parseGviz(payload: string) {
  const start = payload.indexOf("{");
  const end = payload.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Respuesta no reconocible de Google Sheets");
  const parsed = JSON.parse(payload.slice(start, end + 1));
  const table = parsed?.table;
  const headers = (table?.cols ?? []).map((column: { label?: string; id?: string }, index: number) =>
    column.label || column.id || `Columna ${index + 1}`
  );
  return (table?.rows ?? [])
    .map((row: { c?: Array<{ v?: unknown } | null> }) =>
      Object.fromEntries(headers.map((header: string, index: number) => [header, row.c?.[index]?.v ?? null]))
    )
    .filter((row: Record<string, unknown>) => Object.values(row).some(value => value !== null && value !== ""));
}

function hasOperationalIdentity(row: Record<string, unknown>, key: PanelKey) {
  const aliases = key === "aforo"
    ? ["ID_Aforo", "ID_Cuartel"]
    : ["ID Registro", "ID Cuartel", "Cuartel", "Caseta", "Equipo"];
  return aliases.some((alias) => {
    const value = row[alias];
    return value !== null && value !== undefined && String(value).trim() !== "";
  });
}

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("panel") as PanelKey | null;
  if (!key || !(key in SOURCES)) return Response.json({ error: "Panel no válido" }, { status: 400 });

  try {
    const response = await fetch(`${SOURCES[key]}&t=${Date.now()}`, {
      headers: { "User-Agent": "Agricola-Yoye/1.0" },
      cache: "no-store",
    } as RequestInit);
    if (!response.ok) throw new Error(`Google Sheets respondió ${response.status}`);
    const rows = parseGviz(await response.text()).filter((row) => hasOperationalIdentity(row, key));
    if (!rows.length) throw new Error("La hoja no entregó registros");
    return Response.json(
      { panel: key, rows, updatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate", "X-Content-Type-Options": "nosniff" } }
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No fue posible sincronizar la fuente" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
