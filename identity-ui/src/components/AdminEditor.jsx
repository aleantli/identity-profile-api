// src/components/AdminEditor.jsx

// Admin-only editor for creating/updating a user's profile contexts.
//
// Design notes (why this component exists):
// - The backend enforces RBAC and context-level filtering. Admins are allowed
//   to write full profiles; everyone else is read-only. This UI reflects that.
// - Keep state local and minimal; no global store needed for this small panel.
// - UX goal: fast admin workflow (load existing → tweak fields → save once).
//
// Data contract with backend:
// - GET  /api/profile/:username (JWT required)
//   returns a filtered object { social?, legal?, religious? } for the target user.
//   Admins typically see all fields; others see a subset.
// - POST /api/profile/:username (JWT required, admin-only)
//   expects { identity_data: { social?, legal?, religious? } }
//
// Notes:
// - Intentionally send exactly the three contexts
//   If contexts expand later (e.g., "medical", "work"), this component should
//   be extended to add fields and keep payload structure consistent.
// - Keep error messages human-readable and dump server JSON for debugging.

import React, { useState } from 'react';

export default function AdminEditor({ token }) {

  // Local form state
  const [username, setUsername]   = useState(''); // target account to edit
  const [social, setSocial]       = useState(''); // context: social
  const [legal, setLegal]         = useState(''); // context: legal
  const [religious, setRel]       = useState(''); // context: religious
  const [msg, setMsg]             = useState(''); // status/feedback to user
  const [loading, setLoading]     = useState(false); // simple in-flight flag

  // Load existing profile for a username
  // Rationale: quick "fetch then edit" flow so admins don't retype everything.

  const loadExisting = async () => {
    if (!username) { setMsg('Enter a username first.'); return; }
    setLoading(true); setMsg('');
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(username)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Try to parse the body even when not OK, to surface error JSON in msg.
      const data = await res.json();
      if (!res.ok) {
        // Show HTTP code + any backend payload to make debugging easier.
        setMsg(`HTTP ${res.status} ${res.statusText}: ${JSON.stringify(data)}`);
        return;
      }
      // Defensive defaulting: unknown/missing context -> empty string.
      setSocial(data.social ?? '');
      setLegal(data.legal ?? '');
      setRel(data.religious ?? '');
      setMsg('Loaded.');
    } catch (e) {
      // Network/parse errors are surfaced plainly to the admin.
      setMsg(`Network error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };


  // Save profile (create-or-update)
  const saveProfile = async () => {
    if (!username) { setMsg('Enter a username first.'); return; }
    setLoading(true); setMsg('');
    try {
      const body = {
        identity_data: {
          social, legal, religious
        }
      };
      const res = await fetch(`/api/profile/${encodeURIComponent(username)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      setMsg((res.ok ? 'Yes' : 'No ') + (typeof data === 'object' ? JSON.stringify(data) : String(data)));
    } catch (e) {
      setMsg(`Network error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Render
  
  return (
    <div>
      <h2 style={{ margin:'8px 0' }}>Admin: Create / Update Profile</h2>

      {/* Top row: username input + load button */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, alignItems:'start' }}>
        <div style={{ gridColumn:'1 / -1', display:'flex', gap:8 }}>
          <input
            placeholder="Username (e.g. bob)"
            value={username}
            onChange={e => setUsername(e.target.value)}
            style={{ padding:8, border:'1px solid #ccc', borderRadius:6, flex:1 }}
          />
          <button onClick={loadExisting} disabled={loading} style={{ padding:'8px 12px' }}>
            {loading ? 'Loading…' : 'Load existing'}
          </button>
        </div>

        {/* Context: social */}
        <div>
          <label style={{ display:'block', fontWeight:600, marginBottom:4 }}>social</label>
          <textarea value={social} onChange={e => setSocial(e.target.value)} rows={3}
            style={{ width:'100%', padding:8, border:'1px solid #ccc', borderRadius:6 }} />
        </div>

        {/* Context: legal */}
        <div>
          <label style={{ display:'block', fontWeight:600, marginBottom:4 }}>legal</label>
          <textarea value={legal} onChange={e => setLegal(e.target.value)} rows={3}
            style={{ width:'100%', padding:8, border:'1px solid #ccc', borderRadius:6 }} />
        </div>

        {/* Context: religious */}
        <div>
          <label style={{ display:'block', fontWeight:600, marginBottom:4 }}>religious</label>
          <textarea value={religious} onChange={e => setRel(e.target.value)} rows={3}
            style={{ width:'100%', padding:8, border:'1px solid #ccc', borderRadius:6 }} />
        </div>

        {/* Save button */}
        <div style={{ alignSelf:'end' }}>
          <button onClick={saveProfile} disabled={loading} style={{ padding:'10px 14px' }}>
            {loading ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {/* Inline message area: success/HTTP errors/JSON dumps */}
      {msg && (
        <div style={{ marginTop:12, background:'#f7f7f7', padding:10, borderRadius:8, whiteSpace:'pre-wrap' }}>
          {msg}
        </div>
      )}
    </div>
  );
}
