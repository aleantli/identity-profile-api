// src/components/ProfileViewer.jsx
// Profile Viewer UI for fetching one or many profiles, filtered by role/context.
//
// Purpose:
// - Demonstrates role-based + context-based filtering enforced by backend.
// - Lets user explore which fields they are allowed to see.
// - Provides both "Fetch One" (single username) and "Show All" (list of all users).
//
// Notes:
// - Token and role are passed in from parent (App.js).
// - Support raw JSON text output and structured table rendering because sometimes backend errors / debug output aren't valid JSON
//
// Backend contract:
//   GET /api/profile/:username[?context=...]   -> one profile, context-filtered
//   GET /api/profiles[?context=...]            -> all profiles, context-filtered

import React, { useState } from 'react';
import ResultsTable from './ResultsTable';

export default function ProfileViewer({ token, role }) {

  // Local state

  const [username, setUsername]     = useState('');   // input for single lookup
  const [context, setContext]       = useState('all'); // default: all allowed contexts
  const [loading, setLoading]       = useState(false); // API in-flight state

  // For results display: raw text vs parsed JSON.
  const [rawText, setRawText]       = useState('');
  const [structured, setStructured] = useState(null); // null | object | array


  // Generic API call wrapper
  // Always resets prior output, handles JSON vs text gracefully, and shows HTTP errors inline.
  const callApi = async (url) => {
    setLoading(true);
    setRawText('');
    setStructured(null);
    try {
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,  // pass JWT for role filtering
          Accept: 'application/json'
        }
      });
      const text = await res.text();
      let parsed = null;
      try { parsed = JSON.parse(text); } catch { /* fallback to raw text */ }

      if (!res.ok) {
        // Example: 403 Forbidden if context not allowed
        setRawText(
          `HTTP ${res.status} ${res.statusText}\n` +
          (parsed ? JSON.stringify(parsed, null, 2) : text)
        );
      } else {
        // If valid JSON → store structured, else fallback to raw string.
        if (Array.isArray(parsed)) setStructured(parsed);
        else if (parsed && typeof parsed === 'object') setStructured(parsed);
        else setRawText(text);
      }
    } catch (e) {
      setRawText(`Network error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };


  // Fetch a single profile

  const fetchProfile = async () => {
    if (!username) { setRawText('Enter a username first.'); return; }
    const url = context === 'all'
      ? `/api/profile/${encodeURIComponent(username)}`
      : `/api/profile/${encodeURIComponent(username)}?context=${encodeURIComponent(context)}`;
    await callApi(url);
  };


  // Fetch all profiles (admin/hr/friend)

  const fetchAll = async () => {
    const url = context === 'all'
      ? `/api/profiles`
      : `/api/profiles?context=${encodeURIComponent(context)}`;
    await callApi(url);
  };


  // Context options

  // Hardcoded for prototype; in a production system this could be fetched dynamically from backend (/api/contexts).
  const contexts = ['all', 'social', 'legal', 'religious'];

  // Friendly hint to user: clarifies what "all" means for their role.
  const allowedHint =
    role === 'admin' ? 'all contexts' :
    role === 'hr'    ? 'legal + social' :
                       'social';


  // Render

  return (
    <div>
      <h2 style={{ margin:'8px 0' }}>Profile Viewer</h2>

      <div style={{ fontSize:12, color:'#666', marginBottom:8 }}>
        Your role: <b>{role}</b> (you can see {allowedHint})
      </div>

      {/* Input controls */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:8 }}>
        <input
          style={{ padding:8, border:'1px solid #ccc', borderRadius:6, flex:'1 1 240px' }}
          placeholder="Username (e.g. bob)"
          value={username}
          onChange={e => setUsername(e.target.value)}
        />
        <select
          style={{ padding:8, border:'1px solid #ccc', borderRadius:6 }}
          value={context}
          onChange={e => setContext(e.target.value)}
        >
          {contexts.map(c => (
            <option key={c} value={c}>
              {c === 'all' ? 'All (allowed)' : c}
            </option>
          ))}
        </select>

        <button
          onClick={fetchProfile}
          disabled={loading}
          style={{ padding:'8px 12px' }}
        >
          {loading ? 'Loading…' : 'Fetch One'}
        </button>
        <button
          onClick={fetchAll}
          disabled={loading}
          style={{ padding:'8px 12px' }}
        >
          {loading ? 'Loading…' : 'Show All'}
        </button>
      </div>

      {/* Results area */}
      {Array.isArray(structured) ? (
        // Case: multiple records
        <ResultsTable rows={structured} />
      ) : structured && typeof structured === 'object' ? (
        // Case: single record
        <ResultsTable rows={[structured]} />
      ) : (
        // Fallback: raw text (errors or non-JSON responses)
        <pre style={{ background:'#f7f7f7', padding:12, borderRadius:8, whiteSpace:'pre-wrap' }}>
          {rawText || '—'}
        </pre>
      )}
    </div>
  );
}

