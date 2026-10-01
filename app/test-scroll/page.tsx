"use client";

export default function TestScroll() {
  return (
    <main style={{ minHeight: "300vh", padding: "2rem", background: "#000" }}>
      <h1 style={{ color: "#fff", fontSize: "2rem", marginBottom: "2rem" }}>
        Test Scroll Page
      </h1>
      <p style={{ color: "#888", marginBottom: "1rem" }}>
        Scroll down to test smooth scrolling
      </p>
      <div style={{
        position: "fixed",
        top: "20px",
        right: "20px",
        background: "#111",
        padding: "10px 20px",
        borderRadius: "8px",
        border: "1px solid #333",
        color: "#fff"
      }}>
        Check console for __lenisInstance
      </div>
      
      <div style={{ height: "50vh", background: "linear-gradient(180deg, #111 0%, #222 100%)", margin: "2rem 0", borderRadius: "12px" }} />
      <div style={{ height: "50vh", background: "linear-gradient(180deg, #222 0%, #333 100%)", margin: "2rem 0", borderRadius: "12px" }} />
      <div style={{ height: "50vh", background: "linear-gradient(180deg, #333 0%, #444 100%)", margin: "2rem 0", borderRadius: "12px" }} />
    </main>
  );
}
