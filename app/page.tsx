export default function Home() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f4f1e8", color: "#173f31", fontFamily: "system-ui, sans-serif" }}>
      <p>Abriendo Agrícola Yoye…</p>
      {/* External file (not an inline script) so the redirect executes under the
          Content-Security-Policy script-src, which allows 'self' but not 'unsafe-inline'. */}
      <script src="/home-redirect.js" async />
      <noscript><a href="/app/index.html">Abrir Agrícola Yoye</a></noscript>
    </main>
  );
}
