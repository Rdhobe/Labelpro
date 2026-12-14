import { useEffect, useState } from "react";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/router";
import { ArrowRight, FileDown, Printer, Shield, Settings2, Upload, MousePointer2, History as HistoryIcon, Lock } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) router.push("/stickers");
      else setLoading(false);
    });
    return () => unsub();
  }, [router]);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <div className="loading"><div className="spinner"></div><p style={{ color: "#fff" }}>Loading...</p></div>
      </div>
    );
  }

  const steps = [
    { n: "01", icon: <Upload size={26} />, title: "Upload your Excel", text: "Frame-size sheet — WO, description, height, width, thickness, project, flat, qty. Start from the downloadable example file." },
    { n: "02", icon: <MousePointer2 size={26} />, title: "Design by dragging", text: "Drag columns onto the sticker canvas, resize and restyle text, save your own templates. The default layout is locked." },
    { n: "03", icon: <Printer size={26} />, title: "Generate & print", text: "One click renders every sticker (row × qty) and prints 100×40mm labels for your TSC printer. Batches save to your history." },
  ];

  const features = [
    { icon: <Settings2 size={26} />, title: "Custom column mapping", text: "Headers renamed or reordered? Remap them in Settings — no code changes, no redeploy." },
    { icon: <HistoryIcon size={26} />, title: "Per-user history", text: "Every batch saves under your account. Reopen, re-render and reprint anytime — admins can review users' batches." },
    { icon: <Lock size={26} />, title: "Shared templates, safe defaults", text: "Everyone can use any template; only its creator can edit it. The built-in default can never be overwritten." },
    { icon: <Shield size={26} />, title: "Nothing unnecessary stored", text: "Raw Excel files and sticker images never leave your browser — only the rows + template snapshot behind each batch." },
  ];

  return (
    <div className="container">
      {/* Nav */}
      <nav className="landing-nav glass-bar animate-in" aria-label="Main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Labelpro" className="brand-logo" />
        <div className="nav-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="/example.xlsx" download>Example Excel</a>
          <button className="btn-secondary btn-small" onClick={() => router.push("/login")}>Login</button>
          <button className="btn-primary btn-small" onClick={() => router.push("/signup")}>Get Started <ArrowRight size={15} /></button>
        </div>
      </nav>

      {/* Hero */}
      <div className="hero-grid">
        <div>
          <div className="animate-in"><span className="badge">Door-frame stickers from Excel</span></div>
          <h1 className="hero-title animate-in" style={{ marginTop: "1rem", animationDelay: ".08s" }}>
            Your Excel sheet,<br />printed as <span className="gradient-text">perfect stickers.</span>
          </h1>
          <p className="hero-subtitle animate-in" style={{ margin: "0 0 1.8rem", animationDelay: ".16s" }}>
            Upload WO numbers and frame sizes, arrange them on the sticker with drag-and-drop,
            and print 100×40mm labels on your TSC printer — in seconds, with no BarTender manual editing.
          </p>
          <div className="hero-ctas animate-in" style={{ display: "flex", gap: 10, flexWrap: "wrap", animationDelay: ".24s" }}>
            <button className="btn-primary" onClick={() => router.push("/signup")} style={{ fontSize: 15, padding: "13px 30px" }}>Start Generating <ArrowRight size={18} /></button>
            <a className="btn-secondary" href="/example.xlsx" download style={{ textDecoration: "none" }}><FileDown size={17} /> Download example.xlsx</a>
          </div>
          {!isFirebaseConfigured && (
            <p className="animate-in" style={{ color: "#fbbf24", marginTop: "1.2rem", fontSize: 13.5, animationDelay: ".3s" }}>
              Firebase is not configured yet — add NEXT_PUBLIC_FIREBASE_* values to .env.local to enable login.
            </p>
          )}
          <div className="stat-strip animate-in" style={{ textAlign: "left", animationDelay: ".32s" }}>
            <div className="stat-item"><strong>100 × 40 mm</strong><span>TSC label size</span></div>
            <div className="stat-item"><strong>Row × QTY</strong><span>Bulk generation</span></div>
            <div className="stat-item"><strong>Drag & drop</strong><span>Template editor</span></div>
            <div className="stat-item"><strong>Per-user</strong><span>History + admin review</span></div>
          </div>
        </div>

        <div className="hero-visual animate-pop" style={{ animationDelay: ".2s" }}>
          <span className="float-chip" style={{ top: -14, left: 6 }}><Settings2 size={14} /> Drag editor</span>
          <span className="float-chip" style={{ bottom: -14, right: 6, animationDelay: "1.4s" }}><Printer size={14} /> TSC TTP-244 Pro</span>
          <div className="hero-sticker" aria-hidden="true" style={{ margin: 0 }}>
            <div className="hs-line" style={{ fontSize: 27 }}>WO.NO- 707.48</div>
            <div className="hs-line" style={{ fontSize: 27 }}>MAIN DOOR FRAME</div>
            <div className="hs-line" style={{ fontSize: 27 }}>1080 X 2345 X 223 MM</div>
            <div className="hs-line" style={{ fontSize: 27 }}>KUMAR PROPERTIES</div>
            <div style={{ fontSize: 12.5, marginTop: 6, color: "#333" }}>KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)</div>
          </div>
        </div>
      </div>

      {/* How it works */}
      <section id="how" style={{ padding: "3rem 0 0.5rem" }}>
        <h2 className="section-title animate-in">From sheet to sticker in three steps</h2>
        <p className="section-sub animate-in" style={{ animationDelay: ".06s" }}>No approvals, no waiting — sign in and generate.</p>
        <div className="feature-grid" style={{ paddingTop: "1.4rem" }}>
          {steps.map((s, i) => (
            <div key={s.n} className="feature-card animate-in" style={{ animationDelay: `${0.08 + i * 0.1}s`, textAlign: "left" }}>
              <div className="icon-badge" style={{ margin: "0 0 1rem" }}>{s.icon}</div>
              <div className="step-num">{s.n}</div>
              <h3 style={{ marginTop: 4 }}>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features bento */}
      <section id="features" style={{ padding: "1rem 0 0.5rem" }}>
        <h2 className="section-title animate-in">Built for the factory floor</h2>
        <p className="section-sub animate-in" style={{ animationDelay: ".06s" }}>Everything adjusts in-app — headers, lines, fonts, label size.</p>
        <div className="bento-grid" style={{ marginTop: "1.4rem" }}>
          <div className="feature-card bento-wide animate-in" style={{ textAlign: "left" }}>
            <div className="icon-badge" style={{ margin: "0 0 1rem" }}><MousePointer2 size={26} /></div>
            <h3>Drag-and-drop sticker designer</h3>
            <p>Every Excel column becomes a draggable element. Drop it on the canvas, resize it, change fonts, save it as your template — shared via Firebase, editable only by its creator.</p>
            <div className="mini-canvas" aria-hidden="true">
              <span className="mini-el" style={{ top: "8%", fontSize: 21 }}>WO.NO- 707.48</span>
              <span className="mini-el" style={{ top: "32%", fontSize: 21, outline: "2px solid #0866E8", outlineOffset: 3 }}>MAIN DOOR FRAME</span>
              <span className="mini-el" style={{ top: "56%", fontSize: 21 }}>1080 X 2345 X 223 MM</span>
              <span className="mini-el" style={{ top: "80%", fontSize: 11, fontWeight: 600 }}>KUMAR PARK RESIDENCY…</span>
            </div>
          </div>
          {features.map((f, i) => (
            <div key={f.title} className="feature-card animate-in" style={{ animationDelay: `${0.08 + i * 0.08}s`, textAlign: "left" }}>
              <div className="icon-badge" style={{ margin: "0 0 1rem" }}>{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="glass-bar animate-in" style={{ margin: "2.6rem 0 3rem", textAlign: "center", padding: "2.2rem 1.4rem" }}>
        <h2 className="section-title">Ready to print your first batch?</h2>
        <p className="section-sub" style={{ marginBottom: "1.3rem" }}>Download the example Excel, upload it, and watch it become stickers.</p>
        <button className="btn-primary" onClick={() => router.push("/signup")} style={{ fontSize: 15, padding: "13px 32px" }}>Get Started <ArrowRight size={18} /></button>
      </section>

      <footer style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, paddingBottom: "2rem" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Vevij" className="brand-logo" style={{ height: 34 }} />
          <span style={{ color: "rgba(255,255,255,.6)", fontSize: 13 }}>Door-frame stickers, straight from Excel.</span>
        </span>
        <span style={{ color: "rgba(255,255,255,.5)", fontSize: 13 }}>© 2026 Labelpro · Next.js + Firebase</span>
      </footer>
    </div>
  );
}
