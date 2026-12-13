import { useState, useEffect } from "react";
import { loginWithEmail, registerWithEmail, auth, isFirebaseConfigured } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/router";
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, (user) => { if (user) router.push("/stickers"); });
    return () => unsub();
  }, [router]);

  const validateForm = () => {
    if (!email || !password) { setError("Please fill in all fields"); return false; }
    if (password.length < 6) { setError("Password must be at least 6 characters long"); return false; }
    if (isRegister && password !== confirmPassword) { setError("Passwords don't match"); return false; }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;
    setLoading(true);
    try {
      if (isRegister) await registerWithEmail(email, password);
      else await loginWithEmail(email, password);
    } catch (err) {
      const map = {
        "auth/email-already-in-use": "This email is already registered. Please sign in instead.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/user-not-found": "No account found with this email. Please register first.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-credential": "Incorrect email or password. Please try again.",
        "auth/weak-password": "Password is too weak. Please choose a stronger password.",
        "auth/operation-not-allowed": "Email/password sign-in is not enabled for this Firebase project. Enable it in the Firebase console.",
      };
      setError(map[err.code] || err.message || "An error occurred. Please try again.");
    } finally { setLoading(false); }
  };

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "2rem 0" }}>
        <div className="card animate-pop" style={{ width: "100%", maxWidth: 480, boxShadow: "0 34px 80px -20px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.5), 0 0 60px -18px rgba(118,75,162,.55)" }}>
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <button onClick={() => router.push("/")} style={{ background: "none", border: "none", color: "#818cf8", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, marginBottom: "1rem" }}>
              <ArrowLeft size={20} /> Back to Home
            </button>
            <div style={{ marginBottom: "1.1rem" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Vevij Stickers" className="brand-logo" style={{ height: 74, maxWidth: 260 }} />
            </div>
            <h2 style={{ marginBottom: ".5rem", color: "#f1f5f9" }}>{isRegister ? "Create Account" : "Welcome Back"}</h2>
            <p style={{ color: "#94a3b8" }}>{isRegister ? "Sign up to start generating stickers from your Excel data" : "Sign in to continue to the sticker generator"}</p>
          </div>
          {!isFirebaseConfigured && <div className="error-message">Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local and restart the dev server.</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email"><Mail size={18} style={{ color: "#818cf8" }} /> Email Address</label>
              <input id="email" type="email" className="form-input" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="password"><Lock size={18} style={{ color: "#818cf8" }} /> Password</label>
              <div style={{ position: "relative" }}>
                <input id="password" type={showPassword ? "text" : "password"} className="form-input" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ paddingRight: 50 }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility" style={{ position: "absolute", right: 15, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#818cf8" }}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
              </div>
            </div>
            {isRegister && (
              <div className="form-group">
                <label className="form-label" htmlFor="confirm"><Lock size={18} style={{ color: "#818cf8" }} /> Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input id="confirm" type={showConfirmPassword ? "text" : "password"} className="form-input" placeholder="Confirm your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required style={{ paddingRight: 50 }} />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label="Toggle confirm password visibility" style={{ position: "absolute", right: 15, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#818cf8" }}>{showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
                </div>
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%", marginTop: ".5rem" }}>
              {loading ? (isRegister ? "Creating Account..." : "Signing In...") : (isRegister ? "Create Account" : "Sign In")}
            </button>
          </form>
          {error && <div className="error-message">{error}</div>}
          <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 14, color: "#94a3b8" }}>
            {isRegister ? "Already have an account?" : "New here?"}{" "}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setError(""); }} style={{ background: "none", border: "none", color: "#818cf8", fontWeight: 600, cursor: "pointer" }}>
              {isRegister ? "Sign in" : "Create account"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
