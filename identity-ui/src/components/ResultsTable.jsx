// src/components/ResultsTable.jsx
import React, { useMemo, useState } from 'react';

export default function ResultsTable({ rows }) {
  // rows is an array of objects
  const [sortKey, setSortKey] = useState('username');
  const [asc, setAsc]         = useState(true);
  const [query, setQuery]     = useState('');

  // Compute all column keys from rows
  // Use useMemo to avoid recomputing on every render unless rows change.
  const columns = useMemo(() => {
    const allKeys = new Set();
    (rows || []).forEach(r => Object.keys(r || {}).forEach(k => allKeys.add(k)));
    const ordered = Array.from(allKeys);
    // put username first if present
    ordered.sort((a, b) => {
      if (a === 'username') return -1;
      if (b === 'username') return 1;
      return a.localeCompare(b);
    });
    return ordered;
  }, [rows]);

  // Filter rows by query and sort by sortKey/asc
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows || [];
    if (q) {
      out = out.filter(r =>
        Object.values(r || {}).some(v => String(v ?? '').toLowerCase().includes(q))
      );
    }
    // Sort by sortKey and asc/desc
    out = [...out].sort((a, b) => {
      const va = (a?.[sortKey] ?? '').toString().toLowerCase();
      const vb = (b?.[sortKey] ?? '').toString().toLowerCase();
      if (va < vb) return asc ? -1 : 1;
      if (va > vb) return asc ? 1 : -1;
      return 0;
    });
    return out;
  }, [rows, query, sortKey, asc]);

  // Handle header click: toggle asc/desc if same key, else set new key and asc=true
  const onHeaderClick = (key) => {
    if (key === sortKey) setAsc(!asc);
    else { setSortKey(key); setAsc(true); }
  };

  // Handle empty or no data
  if (!rows || rows.length === 0) {
    return (
      <div style={{ padding: 8, background:'#f7f7f7', borderRadius: 8 }}>
        No rows.
      </div>
    );
  }

  // Render
  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <input
          placeholder="Filter…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{ padding: 8, border: '1px solid #ccc', borderRadius: 6, width: '100%' }}
        />
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width:'100%', borderCollapse:'collapse' }}>
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col}
                  onClick={() => onHeaderClick(col)}
                  style={{
                    textAlign:'left',
                    cursor:'pointer',
                    borderBottom:'1px solid #ddd',
                    padding:'8px 6px',
                    whiteSpace:'nowrap'
                  }}
                  title="Click to sort!"
                >
                  {col}{' '}
                  {sortKey === col ? (asc ? '▲' : '▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, idx) => (
              <tr key={idx} style={{ borderTop:'1px solid #f0f0f0' }}>
                {columns.map(c => (
                  <td key={c} style={{ padding:'8px 6px', verticalAlign:'top' }}>
                    {formatCell(r?.[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Format cell value for display to make sure objects are pretty-printed
function formatCell(v) {
  if (v == null) return '';
  if (typeof v === 'object') return <pre style={{ margin:0 }}>{JSON.stringify(v, null, 2)}</pre>;
  return String(v);
}
