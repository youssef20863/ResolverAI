import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const apiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [solving, setSolving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setAuthLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        if (!data.session) {
          setInfoMsg("Account created. Check your email if confirmation is enabled, then log in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      setErrorMsg(err.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    setErrorMsg("");
    await supabase.auth.signOut();
    setSolution("");
  }

  async function handleSolve(e) {
    e.preventDefault();
    if (!problem.trim()) return;

    setErrorMsg("");
    setSolution("");
    setSolving(true);

    try {
      const accessToken = session?.access_token;
      const response = await fetch(`${apiUrl}/solve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ problem }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to solve problem");
      }

      setSolution(data.solution || "");
    } catch (err) {
      setErrorMsg(err.message || "Network error");
    } finally {
      setSolving(false);
    }
  }

  if (!session) {
    return (
      <div style={{ maxWidth: 420, margin: "60px auto", padding: 24, fontFamily: "sans-serif" }}>
        <h2>Resolver-AI — {isSignUp ? "Sign Up" : "Log In"}</h2>
        <form onSubmit={handleAuthSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ padding: 10 }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: 10 }}
          />
          <button type="submit" disabled={authLoading} style={{ padding: 10, cursor: "pointer" }}>
            {authLoading ? "Please wait..." : isSignUp ? "Create Account" : "Log In"}
          </button>
        </form>

        {errorMsg && <p style={{ color: "#e55353", marginTop: 12 }}>{errorMsg}</p>}
        {infoMsg && <p style={{ color: "#4ea8de", marginTop: 12 }}>{infoMsg}</p>}

        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setErrorMsg("");
            setInfoMsg("");
          }}
          style={{ marginTop: 16, background: "none", border: "none", color: "#60a5fa", cursor: "pointer", padding: 0 }}
        >
          {isSignUp ? "Already have an account? Login" : "Need an account? Sign Up"}
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 760, margin: "40px auto", padding: 24, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2>Resolver-AI</h2>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ fontSize: 14 }}>{session.user.email}</span>
          <button type="button" onClick={handleLogout} style={{ padding: "6px 12px", cursor: "pointer" }}>
            Log Out
          </button>
        </div>
      </div>

      <form onSubmit={handleSolve} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <textarea
          rows={5}
          placeholder="Describe your problem..."
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          required
          style={{ padding: 12 }}
        />
        <button type="submit" disabled={solving} style={{ padding: 10, cursor: "pointer" }}>
          {solving ? "Solving..." : "Solve"}
        </button>
      </form>

      {errorMsg && <p style={{ color: "#e55353", marginTop: 12 }}>{errorMsg}</p>}

      {solution && (
        <div style={{ marginTop: 24, padding: 16, border: "1px solid #333", borderRadius: 8, whiteSpace: "pre-wrap" }}>
          {solution}
        </div>
      )}
    </div>
  );
}