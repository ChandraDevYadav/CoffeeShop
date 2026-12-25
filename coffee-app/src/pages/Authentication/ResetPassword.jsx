import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";

const ResetPassword = () => {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") || "");
  useEffect(() => {
    if (token) window.history.replaceState(null, "", window.location.pathname);
  }, [token]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    try {
      const response = token
        ? await api.post("/api/auth/reset-password", { token, newPassword: password })
        : await api.post("/api/auth/forgot-password", { email });
      setMessage(response.data.message);
      setPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to complete the request.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="auth-card max-w-md mx-auto mt-10 p-6 bg-white">
      <h1 className="text-2xl font-bold mb-4">{token ? "Set a new password" : "Recover your password"}</h1>
      {message && <p role="status" className="mb-4">{message}</p>}
      {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        {token ? (
          <label className="block">New password
            <input type="password" autoComplete="new-password" minLength={12} required
              value={password} onChange={(event) => setPassword(event.target.value)}
              className="block w-full border rounded p-2" />
          </label>
        ) : (
          <label className="block">Email
            <input type="email" autoComplete="email" required value={email}
              onChange={(event) => setEmail(event.target.value)} className="block w-full border rounded p-2" />
          </label>
        )}
        <button disabled={pending} className="auth-submit">
          {pending ? "Please wait…" : token ? "Reset password" : "Send reset link"}
        </button>
      </form>
      <Link to="/login" className="mt-4 inline-block underline">Back to login</Link>
    </main>
  );
};

export default ResetPassword;
