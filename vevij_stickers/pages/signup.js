import { useState, useEffect, useRef } from "react";
import { registerWithEmail, updateUserProfile, auth, isFirebaseConfigured } from "../lib/firebase";
import { saveSignupProfile } from "../lib/profile";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/router";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, User, Building2 } from "lucide-react";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const submitting = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, (user) => {
      // Already signed in (or signup finished — handled in handleSubmit).
      if (user && !submitting.current) router.push("/stickers");
    });
    return () => unsub();
  }, [router]);

  const validateForm = () => {
    if (!name.trim()) { setError("Please enter your full name"); return false; }
    if (!email || !password) { setError("Please fill in all fields"); return false; }
    if (password.length < 6) { setError("Password must be at least 6 characters long"); return false; }
    if (password !== confirmPassword) { setError("Passwords don't match"); return false; }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;
    submitting.current = true;
    setLoading(true);
    try {
      const cred = await registerWithEmail(email, password);
      try {
        await updateUserProfile(cred.user, name.trim());
        await saveSignupProfile(cred.user, { name, company });
      } catch (profileErr) {
        // Non-fatal: the account exists; profile details can be added later.
        console.warn("Signup profile setup failed:", profileErr);
      }
      router.push("/stickers");
    } catch (err) {
      submitting.current = false;
      const map = {
        "auth/email-already-in-use": "This email is already registered. Please sign in instead.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/weak-password": "Password is too weak. Please choose a stronger password.",
        "auth/operation-not-allowed": "Email/password sign-up is not enabled for this Firebase project. Enable it in the Firebase console.",
      };
      setError(map[err.code] || err.message || "An error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "2rem 0" }}>
        <div className="card animate-pop" style={{ width: "100%", maxWidth: 480, boxShadow: "0 34px 80px -20px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.5), 0 0 60px -18px rgba(8,102,232,.55)" }}>
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <button onClick={() => router.push("/")} style={{ background: "none", border: "none", color: "#6FB1FF", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, marginBottom: "1rem" }}>
              <ArrowLeft size={20} /> Back to Home
            </button>
            <div style={{ marginBottom: "1.1rem" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Labelpro" className="brand-logo" style={{ height: 74, maxWidth: 260 }} />
            </div>
            <h2 style={{ marginBottom: ".5rem", color: "#f1f5f9" }}>Create Account</h2>
            <p style={{ color: "#94a3b8" }}>Sign up to start generating stickers from your Excel data</p>
          </div>
          {!isFirebaseConfigured && <div className="error-message">Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local and restart the dev server.</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="name"><User size={18} style={{ color: "#6FB1FF" }} /> Full Name</label>
              <input id="name" type="text" className="form-input" placeholder="Enter your full name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="company"><Building2 size={18} style={{ color: "#6FB1FF" }} /> Company <span style={{ color: "#64748b", fontWeight: 400 }}>(optional)</span></label>
              <input id="company" type="text" className="form-input" placeholder="Company name" value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="email"><Mail size={18} style={{ color: "#6FB1FF" }} /> Email Address</label>
              <input id="email" type="email" className="form-input" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="password"><Lock size={18} style={{ color: "#6FB1FF" }} /> Password</label>
              <div style={{ position: "relative" }}>
                <input id="password" type={showPassword ? "text" : "password"} className="form-input" placeholder="Create a password (min. 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required style={{ paddingRight: 50 }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility" style={{ position: "absolute", right: 15, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6FB1FF" }}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="confirm"><Lock size={18} style={{ color: "#6FB1FF" }} /> Confirm Password</label>
              <div style={{ position: "relative" }}>
                <input id="confirm" type={showConfirmPassword ? "text" : "password"} className="form-input" placeholder="Confirm your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required style={{ paddingRight: 50 }} />
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label="Toggle confirm password visibility" style={{ position: "absolute", right: 15, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6FB1FF" }}>{showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%", marginTop: ".5rem" }}>
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
          {error && <div className="error-message">{error}</div>}
          <div style={{ textAlign: "center", marginTop: "1.25rem", fontSize: 14, color: "#94a3b8" }}>
            Already have an account?{" "}
            <button type="button" onClick={() => router.push("/login")} style={{ background: "none", border: "none", color: "#6FB1FF", fontWeight: 600, cursor: "pointer" }}>
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
