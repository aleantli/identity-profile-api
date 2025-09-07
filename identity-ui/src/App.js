// src/App.js
import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import ProfileViewer from './components/ProfileViewer';
import AdminEditor from './components/AdminEditor';

function parseJwt(token) {
  try {
    const base64 = token.split('.')[1];
    const json = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return {};
  }
}

/** Inline, super-simple audit logs panel (admin-only). */
function AuditLogsPanel({ token, role }) {
  const [limit, setLimit] = useState(100);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // Filters
  const [contextFilter, setContextFilter] = useState("");
  const [allowedFilter, setAllowedFilter] = useState("any"); // any|true|false
  const [fromTs, setFromTs] = useState(""); // "YYYY-MM-DDTHH:MM"
  const [toTs, setToTs] = useState("");     // "YYYY-MM-DDTHH:MM"

  useEffect(() => { load(); }, []); // auto-load on mount

  // Load audit logs with current filters
  async function load() {
    setErr('');
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: String(limit) });
      if (contextFilter.trim()) params.set("context", contextFilter.trim());
      if (allowedFilter !== "any") params.set("allowed", allowedFilter);
      if (fromTs) params.set("from", fromTs);
      if (toTs) params.set("to", toTs);

      const res = await fetch(`/api/audit-logs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setRows(data);
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  // Download current rows as CSV
  function downloadCsv() {
    const headers = ["timestamp","user_id","role","path","context","action","allowed"];
    const lines = rows.map(r =>
      [r.timestamp, r.user_id || "", r.role, r.path, r.context, r.action, String(r.allowed)]
        .map(v => `"${String(v).replace(/"/g,'""')}"`).join(",")
    );
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv" }); // text/csv MIME type
    const url = URL.createObjectURL(blob); // create URL for download
    const a = document.createElement("a"); // create temporary anchor element
    a.href = url; a.download = "audit_logs.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  // Set from/to to last 24h
  function setLast24h() {
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 60 * 60 * 1000); // 24h ago
    // to "YYYY-MM-DDTHH:MM" local
    const fmt = (d) => {
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    setFromTs(fmt(start));
    setToTs(fmt(end));
  }

  // Clear from/to
  function clearDates() {
    setFromTs("");
    setToTs("");
  }

  // Only admins can see logs
  if (role !== 'admin') {
    return (
      <div>
        <h2>Audit Logs</h2>
        <p><b>Admins only.</b> Log in as an admin to view logs.</p>
      </div>
    );
  }

  // Render
  return (
    <div>
      <h2>Audit Logs</h2>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        {/* Limit */}
        <label>
          Limit:{' '}
          <input
            type="number"
            min={1}
            max={500}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            style={{ width: 80 }}
          />
        </label>

        {/* Filters */}
        <input
          placeholder="context (e.g. social)"
          value={contextFilter}
          onChange={(e) => setContextFilter(e.target.value)}
          style={{ padding: 6 }}
        />        
        <select
          value={allowedFilter}
          onChange={(e) => setAllowedFilter(e.target.value)}
          style={{ padding: 6 }}
        >
          <option value="any">allowed: any</option>
          <option value="true">allowed: true</option>
          <option value="false">allowed: false</option>
        </select>

        {/* date range */}
        <label style={{ display:'flex', alignItems:'center', gap:6 }}>
          From:
          <input type="datetime-local" value={fromTs} onChange={(e) => setFromTs(e.target.value)} />
        </label>
        <label style={{ display:'flex', alignItems:'center', gap:6 }}>
          To:
          <input type="datetime-local" value={toTs} onChange={(e) => setToTs(e.target.value)} />
        </label>
        <button onClick={setLast24h}>Last 24h</button>
        <button onClick={clearDates}>Clear dates</button>

        {/*Actions*/}
        <button onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>

        <button onClick={downloadCsv} disabled={!rows.length}>
          Download CSV
        </button>

        {err && <span style={{ color: 'crimson' }}>{err}</span>}
      </div>
      {/* Table */}
      <div style={{ overflowX: 'auto', border: '1px solid #eee' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: '#f7f7f7' }}>
            <tr>
              {['Time', 'User', 'Role', 'Path', 'Context', 'Action', 'Allowed'].map((h) => (
                <th key={h} style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e5e5' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && !loading && (
              <tr><td colSpan={7} style={{ padding: 12, textAlign: 'center' }}>No logs yet</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0', whiteSpace: 'nowrap' }}>
                  {new Date(r.timestamp).toLocaleString()}
                </td>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{r.user_id || '-'}</td>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{r.role}</td>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{r.path}</td>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{r.context}</td>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{r.action}</td>
                <td style={{ padding: 8, borderBottom: '1px solid #f0f0f0' }}>{String(r.allowed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// AdminResetPanel component
function AdminResetPanel({ token }) {
  const [username, setUsername] = useState(""); // target username
  const [contexts, setContexts] = useState(""); // comma-separated (optional)
  const [loading, setLoading] = useState(false); // loading state
  const [msg, setMsg] = useState(""); // success message
  const [err, setErr] = useState(""); // error message

  // Clear all contexts
  async function resetAll() {
    if (!username.trim()) { setErr("Username required"); return; }
    setErr(""); setMsg(""); setLoading(true);
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(username.trim())}/reset`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({}) // no contexts => clear everything
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`); // e.g. 403 Forbidden
      setMsg(body.message || "Profile cleared");
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  // Clear selected contexts only
  async function resetSelected() {
    if (!username.trim()) { setErr("Username required"); return; }
    const list = contexts.split(",").map(s => s.trim()).filter(Boolean); // non-empty
    if (list.length === 0) { setErr("Add at least one context (e.g., social,legal) or use Clear All"); return; } 
    setErr(""); setMsg(""); setLoading(true);
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(username.trim())}/reset`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json", 
          Authorization: `Bearer ${token}` // pass JWT
        },
        body: JSON.stringify({ contexts: list })
      }); // pass contexts to clear
      const body = await res.json().catch(() => ({})); // parse JSON or fallback to {}
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`); // e.g. 403 Forbidden
      setMsg(body.message || "Selected contexts cleared");
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  // Render
  return (
    <div style={{ border: '1px solid #eee', padding: 12, borderRadius: 6 }}>
      <h3 style={{ marginTop: 0 }}>Admin: Reset Profile</h3>
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr', maxWidth: 520 }}>
        <input
          placeholder="username (e.g. friend)"
          value={username} 
          onChange={(e) => setUsername(e.target.value)}
          style={{ padding: 8 }}
        />
        <input
          placeholder="contexts to clear (comma-separated: social,legal) — optional"
          value={contexts}
          onChange={(e) => setContexts(e.target.value)}
          style={{ padding: 8 }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={resetSelected} disabled={loading}>Clear Selected</button>
          <button onClick={resetAll} disabled={loading}>Clear ALL</button>
        </div>
        {loading && <div>Working…</div>}
        {msg && <div style={{ color: 'green' }}>{msg}</div>}
        {err && <div style={{ color: 'crimson' }}>{err}</div>}
      </div>
    </div>
  );
}

// Home component: profile viewer + admin editor + reset panel
function Home({ token, role, onLogout }) {
  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 16 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 12 }}>
        <div>Logged in as: <b>{role || 'unknown'}</b></div>
        <button onClick={onLogout}>Logout</button>
      </div>

      <ProfileViewer token={token} role={role} />

      {role === 'admin' && (
        <>
          <hr style={{ margin: '24px 0' }} />
          <AdminEditor token={token} />

          {/* NEW: Reset panel */}
          <div style={{ marginTop: 16 }}>
            <AdminResetPanel token={token} />
          </div>
        </>
      )}
    </div>
  );
}

// Main App component
export default function App() {
  const [token, setToken] = useState(null);
  const [role, setRole]   = useState(null);
  const [view, setView]   = useState('home'); // 'home' | 'logs'

  // On mount, check for existing token in localStorage
  useEffect(() => {
    const t = localStorage.getItem('jwt') || localStorage.getItem('access_token') || null;
    if (t) {
      setToken(t);
      const payload = parseJwt(t);
      setRole(payload.role || null);
    }
  }, []);

  // Handle login: save token and parse role
  const handleLogin = (jwt) => {
    // Save under both keys so other code can find it
    localStorage.setItem('jwt', jwt);
    localStorage.setItem('access_token', jwt);
    setToken(jwt);
    const payload = parseJwt(jwt);
    setRole(payload.role || null);
  };

  // Handle logout: clear token and role
  const handleLogout = () => {
    localStorage.removeItem('jwt');
    localStorage.removeItem('access_token');
    setToken(null);
    setRole(null);
  };

  // If no token, show login
  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  // Render main app with simple nav
  // Notes:
  // - Home view: profile viewer + admin editor (if admin)
  return (
    <div>
      {/* simple nav */}
      <div style={{ padding: 12, borderBottom: '1px solid #eee', marginBottom: 16, display: 'flex', gap: 12 }}>
        <button onClick={() => setView('home')} disabled={view === 'home'}>Home</button>
        {role === 'admin' && (
          <button onClick={() => setView('logs')} disabled={view === 'logs'}>Audit Logs</button>
        )}
      </div>

      {view === 'home' ? (
        <Home token={token} role={role} onLogout={handleLogout} />
      ) : (
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
          <AuditLogsPanel token={token} role={role} />
        </div>
      )}
    </div>
  );
}
