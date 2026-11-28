"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// MVP login: no email verification. We create an anonymous Supabase session
// and store whatever email was typed in the user's metadata.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Already logged in? Skip straight to the listings.
  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) router.replace("/");
      });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error } = await supabase.auth.signInAnonymously({
      options: { data: { email: email.trim() } },
    });

    if (error) {
      setLoading(false);
      setError(error.message);
      return;
    }

    router.push("/");
  }

  return (
    <main className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-mark">S</span>
          <span>Staff Market</span>
        </div>

        <h1 className="login-title">Login</h1>

        <form onSubmit={handleSubmit} className="login-form">
          <p className="login-hint">Enter your email to continue.</p>
          <div className="divider"><span>Continue with email</span></div>
          <label className="field">
            <span className="field-label">Email</span>
            <input
              type="text"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading || !email.trim()}
          >
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
      </div>
    </main>
  );
}
