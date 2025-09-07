// src/components/Login.jsx
// Simple login form that exchanges username/password for a JWT.
//
// Design rationale:
// - Minimal state: only track username, password, and error message.
// - Easily reset, validate, or add features like trimming whitespace later.
// - On success, call onLogin(access_token) to parent (App.js) stores the JWT.
// - On failure, set an error state and render it above the form.
//   The parent decides what to do with the token.
// Backend contract (from Flask API):
//   POST /auth/login
//   Body: { username, password }
//   Returns: { access_token }
//   401 if credentials invalid.


import React, { useState } from 'react';

export default function Login({ onLogin }) {

  // Local state

  const [username, setUsername] = useState(''); // controlled input for username
  const [password, setPassword] = useState(''); // controlled input for password
  const [error, setError]       = useState(''); // show server or network errors


  // Form submit handler
  // Notes:
  // - Prevents default browser submit (which would reload page).
  // - Clears previous error message.
  // - POSTs to backend, then either raises an error or forwards token.

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      if (!res.ok) {
        // Intentionally throw here to reuse catch logic. Server returns 401 with {"error":"Bad credentials"}.
        throw new Error('Bad credentials');
      }

      // Expect { access_token: "..." }
      const { access_token } = await res.json();
      // Bubble up token so parent can store it in localStorage/state.
      onLogin(access_token);
    } catch (err) {
      // Surface human-readable message; fallback to raw error.message.
      setError(err.message);
    }
  };

  // Render

  return (
    <form onSubmit={submit} className="max-w-sm mx-auto p-4">
      <h2 className="text-xl mb-4">Login</h2>

      {/* Error block (conditionally rendered) */}
      {error && <div className="text-red-500 mb-2">{error}</div>}

      {/* Username input */}
      <input
        className="border p-2 mb-2 w-full"
        placeholder="Username"
        value={username}
        onChange={e => setUsername(e.target.value)}
      />

      {/* Password input (masked by type="password") */}
      <input
        className="border p-2 mb-2 w-full"
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
      />

      {/* Submit button */}
      <button className="bg-blue-500 text-white px-4 py-2" type="submit">
        Login
      </button>
    </form>
  );
}