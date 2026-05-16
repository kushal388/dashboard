import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = 'https://jsonplaceholder.typicode.com/users';

const COLUMNS = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'username', label: 'Username' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'website', label: 'Website' },
  { key: 'company', label: 'Company' },
  { key: 'city', label: 'City' },
];

function normalize(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    website: user.website,
    company: user.company?.name ?? '',
    city: user.address?.city ?? '',
  };
}

function DashboardOne() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [columnSearch, setColumnSearch] = useState(
    COLUMNS.reduce((acc, c) => ({ ...acc, [c.key]: '' }), {})
  );
  const [sort, setSort] = useState({ key: 'id', dir: 'asc' });

  useEffect(() => {
    let cancelled = false;
    fetch(API_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setUsers(data.map(normalize));
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const g = globalSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (g) {
        const hit = COLUMNS.some((c) =>
          String(u[c.key] ?? '').toLowerCase().includes(g)
        );
        if (!hit) return false;
      }
      for (const c of COLUMNS) {
        const q = columnSearch[c.key]?.trim().toLowerCase();
        if (!q) continue;
        if (!String(u[c.key] ?? '').toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [users, globalSearch, columnSearch]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sort.dir === 'asc' ? av - bv : bv - av;
      }
      const as = String(av ?? '').toLowerCase();
      const bs = String(bv ?? '').toLowerCase();
      if (as < bs) return sort.dir === 'asc' ? -1 : 1;
      if (as > bs) return sort.dir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filtered, sort]);

  function toggleSort(key) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  }

  function clearAll() {
    setGlobalSearch('');
    setColumnSearch(COLUMNS.reduce((acc, c) => ({ ...acc, [c.key]: '' }), {}));
  }

  return (
    <>
      <header className="dashboard-header">
        <h1>Dashboard 1 — All Users</h1>
        <p className="subtitle">
          Loads all data upfront · Showing {sorted.length} of {users.length}{' '}
          records
        </p>
      </header>

      <div className="toolbar">
        <input
          className="global-search"
          type="text"
          placeholder="Search across all columns..."
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
        />
        <button className="clear-btn" onClick={clearAll} type="button">
          Clear filters
        </button>
      </div>

      {loading && <div className="state-msg">Loading users…</div>}
      {error && <div className="state-msg error">Error: {error}</div>}

      {!loading && !error && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c.key} onClick={() => toggleSort(c.key)}>
                    <span className="th-label">
                      {c.label}
                      {sort.key === c.key && (
                        <span className="sort-ind">
                          {sort.dir === 'asc' ? ' ▲' : ' ▼'}
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
              <tr className="filter-row">
                {COLUMNS.map((c) => (
                  <th key={c.key}>
                    <input
                      type="text"
                      placeholder={`Filter ${c.label}`}
                      value={columnSearch[c.key]}
                      onChange={(e) =>
                        setColumnSearch((prev) => ({
                          ...prev,
                          [c.key]: e.target.value,
                        }))
                      }
                      onClick={(e) => e.stopPropagation()}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td className="empty" colSpan={COLUMNS.length}>
                    No matching records
                  </td>
                </tr>
              ) : (
                sorted.map((u) => (
                  <tr key={u.id}>
                    {COLUMNS.map((c) => (
                      <td key={c.key}>{u[c.key]}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function buildUrl(base, params) {
  const filtered = Object.fromEntries(
    Object.entries(params || {}).filter(([, v]) => v !== '' && v != null)
  );
  const qs = new URLSearchParams(filtered).toString();
  return qs ? `${base}?${qs}` : base;
}

function SkeletonRows({ rows = 5 }) {
  return (
    <tbody>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="skeleton-row">
          {COLUMNS.map((c) => (
            <td key={c.key}>
              <span className="skeleton-bar" />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

function DashboardTwo() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [requestType, setRequestType] = useState(null); // 'plain' | 'params'
  const [lastUrl, setLastUrl] = useState('');
  const [lastQuery, setLastQuery] = useState('');

  function callApi(type) {
    let url;
    let usedQuery = '';
    if (type === 'plain') {
      url = buildUrl(API_URL, {}); // GET /users  — no params
    } else {
      const name = query.trim();
      if (!name) {
        setError('Please enter a name first');
        setRequestType(null);
        return;
      }
      usedQuery = name;
      url = buildUrl(API_URL, { name }); // GET /users?name=...
    }

    setLastUrl(url);
    setLastQuery(usedQuery);
    setRequestType(type);
    setLoading(true);
    setError(null);
    setResults([]);

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setResults(data.map(normalize));
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }

  function retryLast() {
    if (!requestType) return;
    callApi(requestType);
  }

  function clearAll() {
    setQuery('');
    setResults([]);
    setError(null);
    setRequestType(null);
    setLastUrl('');
    setLastQuery('');
  }

  return (
    <>
      <header className="dashboard-header">
        <h1>Dashboard 2 — Plain GET vs GET with Query Params</h1>
        <p className="subtitle">
          Two buttons hit the same endpoint but build the URL differently. Watch
          the URL trace and result count change.
        </p>
      </header>

      <div className="request-grid">
        <div className="request-card">
          <div className="card-tag plain">PLAIN GET</div>
          <h3>Fetch all users</h3>
          <code className="url-preview">GET {API_URL}</code>
          <p className="card-desc">
            No query params. Backend returns the full list. Filtering, if any,
            would happen on the client.
          </p>
          <button
            className="primary-btn"
            type="button"
            onClick={() => callApi('plain')}
          >
            Send plain GET
          </button>
        </div>

        <div className="request-card">
          <div className="card-tag params">GET + QUERY PARAMS</div>
          <h3>Search by name</h3>
          <code className="url-preview">
            GET {API_URL}?name=&lt;value&gt;
          </code>
          <p className="card-desc">
            Sends a <code>name</code> param. Backend reads it, filters in the
            DB, and returns only matching rows.
          </p>
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              callApi('params');
            }}
          >
            <input
              type="text"
              placeholder="e.g. Leanne Graham"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="primary-btn" type="submit">
              Send GET with param
            </button>
          </form>
        </div>
      </div>

      <div className="toolbar">
        <button className="clear-btn" type="button" onClick={clearAll}>
          Clear results
        </button>
      </div>

      {lastUrl && (
        <div className="url-trace">
          <span
            className={`url-label ${
              requestType === 'plain' ? 'plain' : 'params'
            }`}
          >
            {requestType === 'plain' ? 'PLAIN GET' : 'GET + PARAMS'}
          </span>
          <code>{lastUrl}</code>
        </div>
      )}

      {loading && (
        <>
          <p className="result-summary loading-summary">
            <span className="dot-pulse" /> Calling{' '}
            <code>{lastUrl}</code> …
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c.key}>
                      <span className="th-label">{c.label}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <SkeletonRows rows={5} />
            </table>
          </div>
        </>
      )}

      {error && !loading && (
        <div className="state-card error-card">
          <div className="state-icon error-icon" aria-hidden="true">!</div>
          <h3>Something went wrong</h3>
          <p className="state-detail">{error}</p>
          {lastUrl && (
            <p className="state-subdetail">
              while calling <code>{lastUrl}</code>
            </p>
          )}
          <div className="state-actions">
            {requestType && (
              <button
                className="primary-btn"
                type="button"
                onClick={retryLast}
              >
                Try again
              </button>
            )}
            <button className="clear-btn" type="button" onClick={clearAll}>
              Reset
            </button>
          </div>
        </div>
      )}

      {!loading && !error && requestType && results.length > 0 && (
        <>
          <p className="result-summary">
            Server returned <strong>{results.length}</strong> record
            {results.length === 1 ? '' : 's'}{' '}
            {requestType === 'plain'
              ? '(no filter applied — backend sent everything)'
              : `(backend filtered by name="${lastQuery}")`}
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c.key}>
                      <span className="th-label">{c.label}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((u) => (
                  <tr key={u.id}>
                    {COLUMNS.map((c) => (
                      <td key={c.key}>{u[c.key]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!loading && !error && requestType && results.length === 0 && (
        <div className="state-card empty-card">
          <div className="state-icon empty-icon" aria-hidden="true">∅</div>
          <h3>No results found</h3>
          {requestType === 'params' ? (
            <>
              <p className="state-detail">
                The backend returned 0 records for{' '}
                <code>name="{lastQuery}"</code>.
              </p>
              <p className="state-subdetail">
                JSONPlaceholder does <strong>exact</strong> matching — try a
                full name like <em>Leanne Graham</em> or <em>Ervin Howell</em>.
              </p>
            </>
          ) : (
            <p className="state-detail">
              The endpoint returned an empty list.
            </p>
          )}
          <div className="state-actions">
            <button className="primary-btn" type="button" onClick={retryLast}>
              Retry
            </button>
            <button className="clear-btn" type="button" onClick={clearAll}>
              Reset
            </button>
          </div>
        </div>
      )}

      {!requestType && !loading && !error && (
        <div className="state-card hint-card">
          <div className="state-icon hint-icon" aria-hidden="true">→</div>
          <h3>Ready when you are</h3>
          <p className="state-detail">
            Pick one of the request types above to call the API.
          </p>
          <p className="state-subdetail">
            Watch the URL trace and the result count change between a plain GET
            and a GET with query params.
          </p>
        </div>
      )}
    </>
  );
}

function App() {
  const [page, setPage] = useState('one');

  return (
    <div className="dashboard">
      <nav className="nav">
        <button
          type="button"
          className={`nav-link ${page === 'one' ? 'active' : ''}`}
          onClick={() => setPage('one')}
        >
          Dashboard 1
        </button>
        <button
          type="button"
          className={`nav-link ${page === 'two' ? 'active' : ''}`}
          onClick={() => setPage('two')}
        >
          Dashboard 2
        </button>
      </nav>

      {page === 'one' ? <DashboardOne /> : <DashboardTwo />}
    </div>
  );
}

export default App;
