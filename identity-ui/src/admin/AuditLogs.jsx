import React, { useEffect, useState } from "react";

/** Token Retrieval: Grab the stored JWT (adjust  keys if different). */
function getToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("access_token") ||
    "" // default to empty string if not found
  );
}

/** Decode JWT to read the 'role' claim */
function getRoleFromToken(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role || "stranger";
  } catch {
    return "stranger";
  }
}

export default function AuditLogs() {
  const [token, setToken] = useState(getToken());
  const [role, setRole] = useState(getRoleFromToken(getToken()));
  const [limit, setLimit] = useState(100); // Lots to fetch
  const [rows, setRows] = useState([]); // audit log entries
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setRole(getRoleFromToken(token));
  }, [token]); //When token changes, update role

  async function load() {
    setErr("");
    setLoading(true);
    try {
      const res = await fetch(`/api/audit-logs?limit=${limit}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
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

  
  // Allow pasting the token manually
  function handleTokenChange(e) {
    const t = e.target.value.trim();
    setToken(t);
    
  }

  // Non-admin view: prompt for a valid admin token
  if (role !== "admin") {
    return (
      <div style={{ padding: 16 }}>
        <h2>Audit Logs</h2>
        <p><strong>Admins only.</strong></p>
        <p style={{ marginTop: 8 }}>
          Paste a valid admin JWT to preview:
        </p>
        <textarea
          placeholder="Paste admin JWT here"
          style={{ width: "100%", height: 80 }}
          value={token}
          onChange={handleTokenChange}
        />
        <div style={{ marginTop: 8 }}>
          <button onClick={load} disabled={!token}>
            Try Load with Pasted Token
          </button>
        </div>
        {err && <div style={{ color: "crimson", marginTop: 8 }}>{err}</div>}
        {rows.length > 0 && (
          <LogTable rows={rows} loading={loading} onRefresh={load} limit={limit} setLimit={setLimit} />
        )}
      </div>
    );
  }

  // Admin view: show logs and controls
  return ( 
    <div style={{ padding: 16 }}>
      <h2>Audit Logs</h2>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <label>
          Limit:&nbsp;
          <input
            type="number"
            min={1}
            max={500}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            style={{ width: 80 }}
          />
        </label>
        <button onClick={load} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
        {err && <span style={{ color: "crimson" }}>{err}</span>}
      </div>

      <LogTable rows={rows} loading={loading} onRefresh={load} limit={limit} setLimit={setLimit} />
    </div>
  );
}

function LogTable({ rows, loading, onRefresh, limit, setLimit }) {
  return (
    <div style={{ overflowX: "auto", border: "1px solid #eee" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead style={{ background: "#f7f7f7" }}>
          <tr>
            {["Time", "User", "Role", "Path", "Context", "Action", "Allowed"].map((h) => (
              <th key={h} style={{ textAlign: "left", padding: 8, borderBottom: "1px solid #e5e5e5" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!loading && rows.length === 0 && (
            <tr><td colSpan={7} style={{ padding: 12, textAlign: "center" }}>No logs yet</td></tr>
          )}
          {rows.map((r) => (
            <tr key={r.id}>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0", whiteSpace: "nowrap" }}>
                {new Date(r.timestamp).toLocaleString()}
              </td>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.user_id || "-"}</td>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.role}</td>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.path}</td>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.context}</td>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{r.action}</td>
              <td style={{ padding: 8, borderBottom: "1px solid #f0f0f0" }}>{String(r.allowed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
