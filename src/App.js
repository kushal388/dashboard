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

function DashboardTwo() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [requestType, setRequestType] = useState(null); // 'plain' | 'params'
  const [lastUrl, setLastUrl] = useState('');

  function callApi(type) {
    let url;
    if (type === 'plain') {
      url = buildUrl(API_URL, {}); // GET /users  — no params
    } else {
      const name = query.trim();
      if (!name) {
        setError('Please enter a name first');
        return;
      }
      url = buildUrl(API_URL, { name }); // GET /users?name=...
    }

    setLastUrl(url);
    setRequestType(type);
    setLoading(true);
    setError(null);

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

  function clearAll() {
    setQuery('');
    setResults([]);
    setError(null);
    setRequestType(null);
    setLastUrl('');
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

      {loading && <div className="state-msg">Calling API…</div>}
      {error && <div className="state-msg error">Error: {error}</div>}

      {!loading && !error && requestType && (
        <>
          <p className="result-summary">
            Server returned <strong>{results.length}</strong> record
            {results.length === 1 ? '' : 's'}{' '}
            {requestType === 'plain'
              ? '(no filter applied — backend sent everything)'
              : `(backend filtered by name="${query}")`}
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
                {results.length === 0 ? (
                  <tr>
                    <td className="empty" colSpan={COLUMNS.length}>
                      No records returned
                    </td>
                  </tr>
                ) : (
                  results.map((u) => (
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
        </>
      )}

      {!requestType && !loading && !error && (
        <div className="state-msg">
          Click a button above to make an API call. Notice how the URL trace and
          result count differ between the two request types.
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
