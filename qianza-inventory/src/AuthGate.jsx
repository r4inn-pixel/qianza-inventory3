
import { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import {
  LockKeyhole,
  UserRound,
  Eye,
  EyeOff,
} from "lucide-react";

import "./App.css";

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // =====================================
  // MEMERIKSA SESI LOGIN
  // =====================================

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!active) return;

        setSession(newSession);
        setChecking(false);
      }
    );

    async function checkSession() {
      const { data, error } =
        await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setErrorMessage(error.message);
      }

      setSession(data?.session || null);
      setChecking(false);
    }

    checkSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // =====================================
  // LOGIN ADMIN
  // =====================================

  async function handleLogin(event) {
    event.preventDefault();

    setErrorMessage("");

    const adminUsername =
      import.meta.env.VITE_ADMIN_USERNAME || "admin";

    const adminEmail =
      import.meta.env.VITE_ADMIN_EMAIL;

    if (!adminEmail) {
      setErrorMessage(
        "Email Admin belum diatur di file .env.local."
      );
      return;
    }

    if (username.trim() !== adminUsername) {
      setErrorMessage("Nama pengguna tidak sesuai.");
      return;
    }

    if (!password) {
      setErrorMessage("Password harus diisi.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: adminEmail,
          password: password,
        });

      if (error) {
        setErrorMessage(
          "Login gagal. Periksa kembali username dan password."
        );
        return;
      }

      setSession(data.session);
      setPassword("");
    } catch (error) {
      setErrorMessage(
        "Terjadi kesalahan koneksi. Silakan coba kembali."
      );
    } finally {
      setLoading(false);
    }
  }

  // =====================================
  // LOADING
  // =====================================

  if (checking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f1f5f9",
          color: "#172b46",
          fontWeight: 600,
        }}
      >
        Memeriksa sesi Admin...
      </div>
    );
  }

  // =====================================
  // JIKA SUDAH LOGIN
  // =====================================

  if (session) {
    return children;
  }

  // =====================================
  // HALAMAN LOGIN
  // =====================================

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background:
          "linear-gradient(135deg, #eaf0f8 0%, #f8fafc 100%)",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "410px",
          padding: "35px",
          background: "#ffffff",
          borderRadius: "20px",
          boxShadow:
            "0 15px 45px rgba(15, 23, 42, 0.10)",
          boxSizing: "border-box",
        }}
      >
        {/* LOGO RESMI QIANZA */}

        <div
          style={{
            textAlign: "center",
            marginBottom: "30px",
          }}
        >
          <img
            src="/logo-qianza.png"
            alt="Logo Qianza"
            style={{
              width: "150px",
              height: "150px",
              objectFit: "contain",
              display: "block",
              margin: "0 auto 15px",
              borderRadius: "12px",
              background: "#ffffff",
            }}
          />

          <h2
            style={{
              margin: "0 0 8px",
              color: "#172b46",
              fontSize: "23px",
              fontWeight: 800,
            }}
          >
            QIANZA INVENTORY
          </h2>

          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            Inventory Management System
          </p>
        </div>

        {/* JUDUL LOGIN */}

        <div style={{ marginBottom: "23px" }}>
          <h3
            style={{
              margin: "0 0 7px",
              color: "#172b46",
              fontSize: "19px",
            }}
          >
            Selamat Datang!
          </h3>

          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            Silakan login untuk mengakses aplikasi.
          </p>
        </div>

        {/* FORM LOGIN */}

        <form onSubmit={handleLogin}>
          {/* USERNAME */}

          <div style={{ marginBottom: "18px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              Nama Pengguna
            </label>

            <div style={{ position: "relative" }}>
              <UserRound
                size={18}
                style={{
                  position: "absolute",
                  left: "13px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#94a3b8",
                }}
              />

              <input
                type="text"
                value={username}
                onChange={(event) =>
                  setUsername(event.target.value)
                }
                placeholder="Masukkan username"
                autoComplete="username"
                required
                style={{
                  width: "100%",
                  height: "48px",
                  padding: "0 13px 0 42px",
                  boxSizing: "border-box",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  outlineColor: "#2563eb",
                  fontSize: "14px",
                }}
              />
            </div>
          </div>

          {/* PASSWORD */}

          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                color: "#334155",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              Password
            </label>

            <div style={{ position: "relative" }}>
              <LockKeyhole
                size={18}
                style={{
                  position: "absolute",
                  left: "13px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#94a3b8",
                }}
              />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Masukkan password"
                autoComplete="current-password"
                required
                style={{
                  width: "100%",
                  height: "48px",
                  padding: "0 43px 0 42px",
                  boxSizing: "border-box",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  outlineColor: "#2563eb",
                  fontSize: "14px",
                }}
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword
                    ? "Sembunyikan password"
                    : "Tampilkan password"
                }
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  color: "#64748b",
                  cursor: "pointer",
                }}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* PESAN ERROR */}

          {errorMessage && (
            <div
              style={{
                padding: "12px",
                marginBottom: "17px",
                background: "#fef2f2",
                color: "#b91c1c",
                border: "1px solid #fecaca",
                borderRadius: "8px",
                fontSize: "13px",
              }}
            >
              {errorMessage}
            </div>
          )}

          {/* TOMBOL LOGIN */}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              height: "49px",
              border: "none",
              borderRadius: "9px",
              background: loading
                ? "#64748b"
                : "#172b46",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "14px",
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading
              ? "Memeriksa akun..."
              : "Masuk ke Aplikasi"}
          </button>
        </form>

        {/* FOOTER */}

        <div
          style={{
            marginTop: "27px",
            paddingTop: "18px",
            borderTop: "1px solid #e2e8f0",
            textAlign: "center",
            color: "#94a3b8",
            fontSize: "11px",
          }}
        >
          QIANZA INVENTORY © 2026
          <br />
          Administrator Access
        </div>
      </div>
    </div>
  );
}
