import { useEffect, useState } from "react";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/router";
import { Sticker, Shield, Upload, Settings2, Printer, ArrowRight } from "lucide-react";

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

  const features = [
    { icon: <Upload size={30} />, title: "Excel Upload", text: "Default frame-size format, with customizable column mapping in template settings." },
    { icon: <Settings2 size={30} />, title: "Drag Template Editor", text: "Drag Excel columns onto the sticker canvas, resize and restyle elements, save templates shared via Firebase." },
    { icon: <Printer size={30} />, title: "Thermal Print", text: "One sticker per 100×40mm label for your TSC printer — generated and printed right in the browser." },
    { icon: <Shield size={30} />, title: "Secure Login", text: "Firebase email/password sign-in gates the generator. Uploads never leave your browser." },
  ];

  return (
    <div className="container">
      <div className="hero-section">
        <div className="animate-in" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#c7d2fe", fontWeight: 600, fontSize: 13, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: "1.2rem" }}>
          <Sticker size={18} /> Vevij Stickers
        </div>
        <h1 className="hero-title animate-in" style={{ animationDelay: ".08s" }}>Excel in. <span className="gradient-text">Stickers out.</span></h1>
        <p className="hero-subtitle animate-in" style={{ animationDelay: ".16s" }}>
          Upload your frame-size Excel, customize the sticker with drag-and-drop,
          and print thermal labels — directly, no approval, nothing stored.
        </p>

        <div className="hero-sticker animate-pop" style={{ animationDelay: ".24s" }} aria-hidden="true">
          <div className="hs-line" style={{ fontSize: 26 }}>WO.NO- 707.48</div>
          <div className="hs-line" style={{ fontSize: 26 }}>MAIN DOOR FRAME</div>
          <div className="hs-line" style={{ fontSize: 26 }}>1080 X 2345 X 223 MM</div>
          <div className="hs-line" style={{ fontSize: 26 }}>KUMAR PROPERTIES</div>
          <div style={{ fontSize: 12.5, marginTop: 6, color: "#333" }}>KUMAR PARK RESIDENCY, HADAPSAR PROJECT - BUILDING - B2-A (21 TO 26)</div>
        </div>

        {!isFirebaseConfigured && (
          <p className="animate-in" style={{ color: "#fbbf24", marginBottom: "1.5rem", animationDelay: ".3s" }}>
            Firebase is not configured yet. Add NEXT_PUBLIC_FIREBASE_* values to .env.local, then restart the dev server.
          </p>
        )}
        <div className="animate-in" style={{ animationDelay: ".34s" }}>
          <button className="btn-primary" onClick={() => router.push("/login")} style={{ fontSize: 16, padding: "14px 36px" }}>Get Started <ArrowRight size={18} /></button>
        </div>
      </div>

      <div className="feature-grid">
        {features.map((f, i) => (
          <div key={f.title} className="feature-card animate-in" style={{ animationDelay: `${0.1 + i * 0.09}s` }}>
            <div className="icon-badge">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>
      <p style={{ textAlign: "center", padding: "1rem 0 2.4rem", color: "rgba(255,255,255,.65)", fontSize: 14 }}>© 2026 Vevij Stickers. Built with Next.js and Firebase.</p>
    </div>
  );
}
