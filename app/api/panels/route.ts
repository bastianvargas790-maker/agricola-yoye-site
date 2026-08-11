const SOURCES = {
  acid: "https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/gviz/tq?sheet=Registro%20Aplicaciones&range=A5%3AU45&headers=1&tqx=out%3Ajson",
  descole: "https://docs.google.com/spreadsheets/d/1-HA_ZnwSb63cDKr6lxfw7ydtV4Hcy6CsXQl50TFPHPQ/gviz/tq?sheet=Registro%20Aplicaciones&range=A5%3AU45&headers=1&tqx=out%3Ajson",
  aforo: "https://docs.google.com/spreadsheets/d/1LvjVudRJOVSvECWLiUp8txZfB9aNLGvk-zWd5MY9o7A/gviz/tq?sheet=DB_Aforos&range=A1%3ACC200&headers=1&tqx=out%3Ajson",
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

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("panel") as PanelKey | null;
  if (!key || !(key in SOURCES)) return Response.json({ error: "Panel no válido" }, { status: 400 });

  try {
    const response = await fetch(SOURCES[key], {
      headers: { "User-Agent": "Agricola-Yoye/1.0" },
      cf: { cacheTtl: 120, cacheEverything: true },
    } as RequestInit);
    if (!response.ok) throw new Error(`Google Sheets respondió ${response.status}`);
    const rows = parseGviz(await response.text());
    if (!rows.length) throw new Error("La hoja no entregó registros");
    return Response.json(
      { panel: key, rows, updatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=120", "X-Content-Type-Options": "nosniff" } }
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No fue posible sincronizar la fuente" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
