export default function Home() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f4f1e8", color: "#173f31", fontFamily: "system-ui, sans-serif" }}>
      <p>Abriendo Agrícola Yoye…</p>
      <script dangerouslySetInnerHTML={{ __html: 'window.location.replace("/app/index.html" + window.location.hash);' }} />
      <noscript><a href="/app/index.html">Abrir Agrícola Yoye</a></noscript>
    </main>
  );
}
