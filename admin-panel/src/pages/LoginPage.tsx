import React, { useState, FormEvent } from "react";
import apiClient from "../services/apiClient";
import { useNavigate, Link } from "react-router-dom";


export default function LoginPage() {
  const navigate = useNavigate();

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!mobile.trim() || !password) {
      setError("Please enter your mobile number and password.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/admin-login", {
        mobile: mobile.trim(),
        password,
      });

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("refresh_token", data.refresh_token);
      navigate("/dashboard");
    } catch (err: any) {
      const msg = err?.response?.data?.detail ?? "Login failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logoWrap}>
          <img src="/logo.png" alt="VASTRIO" style={styles.logoImg} />
        </div>
        <div style={styles.subtitle}>Admin Portal</div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleLogin}>
          {/* Mobile */}
          <label style={styles.label}>Mobile Number</label>
          <input
            style={styles.input}
            type="tel"
            placeholder="+91 70933 65129"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
            autoFocus
          />

          {/* Password */}
          <label style={styles.label}>Password</label>
          <div style={styles.passwordWrap}>
            <input
              style={{ ...styles.input, marginBottom: 0, paddingRight: 44 }}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              style={styles.eyeBtn}
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
          <div style={{ marginBottom: 20 }} />

          <button
            style={{ ...styles.btn, opacity: loading ? 0.6 : 1, cursor: loading ? "not-allowed" : "pointer" }}
            type="submit"
            disabled={loading}
          >
            {loading ? "Verifying…" : "Login →"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 16 }}>
          <Link to="/" style={{ color: "#4A3D6A", fontSize: 12, textDecoration: "none" }}>← Back to Home</Link>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh", backgroundColor: "#0C0917",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  card: {
    backgroundColor: "#150F28", border: "1px solid rgba(155,110,255,0.15)",
    borderRadius: 16, padding: "40px 36px", width: "100%", maxWidth: 400,
  },
  logoWrap: { display: "flex", justifyContent: "center", alignItems: "center", marginBottom: 8 },
  logoImg: { width: 180, height: 80, objectFit: "contain" as const },
  subtitle: {
    fontSize: 12, fontWeight: 700, letterSpacing: "0.15em",
    textTransform: "uppercase" as const, color: "#9B6EFF",
    textAlign: "center" as const, marginBottom: 28,
  },
  error: {
    backgroundColor: "rgba(224,63,120,0.12)", border: "1px solid rgba(224,63,120,0.3)",
    borderRadius: 8, padding: "10px 14px", color: "#FF6BA3",
    fontSize: 13, marginBottom: 16,
  },
  label: {
    display: "block", fontSize: 11, fontWeight: 700,
    letterSpacing: "0.12em", textTransform: "uppercase" as const,
    color: "#857AA8", marginBottom: 8,
  },
  input: {
    display: "block", width: "100%", padding: "13px 14px",
    borderRadius: 10, border: "1.5px solid #2A1F44",
    backgroundColor: "#0C0917", color: "#EDE9FA", fontSize: 16,
    marginBottom: 20, boxSizing: "border-box" as const, outline: "none",
  },
  passwordWrap: { position: "relative" as const },
  eyeBtn: {
    position: "absolute" as const, right: 12, top: "50%",
    transform: "translateY(-50%)", background: "none",
    border: "none", cursor: "pointer", fontSize: 16, padding: 4,
  },
  captchaWrap: { display: "flex", justifyContent: "center", marginBottom: 20 },
  btn: {
    display: "block", width: "100%", padding: "13px",
    borderRadius: 10, border: "none", backgroundColor: "#5A18CE",
    color: "#fff", fontSize: 15, fontWeight: 700, marginBottom: 12,
  },
  note: { textAlign: "center" as const, fontSize: 11, color: "#4A3D6A", margin: 0 },
};
