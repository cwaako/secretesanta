'use client';
import { useEffect, useMemo, useState } from 'react';
import { Snow } from '../Festive';

const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

export default function Admin() {
  const [key, setKey] = useState('');
  const [data, setData] = useState(null);
  const [roster, setRoster] = useState('');
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState('');

  async function load(k = key) {
    setMsg('');
    try {
      const r = await fetch('/api/admin', { headers: { 'x-admin-key': k }, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not load.');
      setData(j); setRoster(j.roster || '');
      try { sessionStorage.setItem('ss-admin', k); } catch {}
    } catch (e) { setData(null); setMsg(e.message); }
  }

  useEffect(() => {
    let k = '';
    try { k = sessionStorage.getItem('ss-admin') || ''; } catch {}
    if (k) { setKey(k); load(k); }
  }, []);

  async function saveRoster() {
    setNote('');
    const r = await fetch('/api/admin', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
      body: JSON.stringify({ roster }),
    }).catch(() => null);
    setNote(r?.ok ? 'Saved.' : "Couldn't save the list.");
    if (r?.ok) setData((d) => ({ ...d, roster }));
  }

  async function copyIn() {
    const t = (data?.responses || []).filter((r) => r.choice === 'in').map((r) => r.name).join('\n');
    try { await navigator.clipboard.writeText(t); setNote('Opt-in names copied.'); } catch { setNote('Copy was blocked. Select the names in the table instead.'); }
  }

  const responses = data?.responses || [];
  const ins = responses.filter((r) => r.choice === 'in').length;
  const outs = responses.length - ins;
  const staff = useMemo(() => roster.split('\n').map((s) => s.trim()).filter(Boolean), [roster]);
  const pending = useMemo(() => {
    const seen = new Set(responses.flatMap((r) => [norm(r.name), norm(r.email)]));
    return staff.length ? staff.filter((n) => !seen.has(norm(n))) : null;
  }, [staff, responses]);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const total = staff.length || responses.length;   // staff list if saved, else responses so far
  const responded = staff.length ? staff.length - pending.length : responses.length;

  return (
    <>
      <Snow />
      <header>
        <p className="org">Q-Sourcing Uganda staff</p>
        <h1>Organiser's tracker</h1>
      </header>
      <section className="admin">
        {!data ? (
          <div className="card">
            <h2>Sign in</h2>
            <form onSubmit={(e) => { e.preventDefault(); load(); }}>
              <label htmlFor="k">Organiser key</label>
              <input type="password" id="k" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="current-password" />
              <div className="row"><button className="go" type="submit">Open tracker</button></div>
              <p className="msg" role="status">{msg}</p>
            </form>
          </div>
        ) : (
          <div className="card">
            <div className="stats">
              <div className="s-in"><b>{pct(ins, total)}%</b><span>Opted in · {ins}</span></div>
              <div className="s-out"><b>{pct(outs, total)}%</b><span>Opted out · {outs}</span></div>
              <div><b>{pending ? pct(pending.length, total) + '%' : '–'}</b><span>Not yet responded{pending ? ' · ' + pending.length : ''}</span></div>
            </div>
            {staff.length > 0 && (
              <div className="rate">
                <div className="rate-top"><b>{pct(responded, staff.length)}% responded</b><span>{responded} of {staff.length} staff</span></div>
                <div className="bar" role="img" aria-label={`${pct(ins, total)}% in, ${pct(outs, total)}% out, ${pct(pending.length, total)}% not yet responded`}>
                  <i className="b-in" style={{ width: pct(ins, total) + '%' }} />
                  <i className="b-out" style={{ width: pct(outs, total) + '%' }} />
                </div>
              </div>
            )}
            {!staff.length && <p className="small">Percentages are of responses so far. Save the staff list below to see them as a share of all staff.</p>}
            <div className="scroll">
              <table className="stack">
                <thead><tr><th>Name</th><th>Response</th><th>Gift hint</th><th>Last updated</th></tr></thead>
                <tbody>
                  {responses.length === 0 ? <tr><td colSpan={4}>No responses yet.</td></tr> : responses.map((r) => (
                    <tr key={r.email || r.name}>
                      <td data-l="Name">{r.name}{r.email ? <><br /><span className="small">{r.email}</span></> : null}</td>
                      <td data-l="Response"><span className={'tag ' + r.choice}>{r.choice === 'in' ? 'In' : 'Out'}</span></td>
                      <td data-l="Gift hint">{r.wish || ''}</td>
                      <td data-l="Updated">{new Date(r.updated_at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="row">
              <button className="btn2" type="button" onClick={() => load()}>Refresh</button>
              <button className="btn2" type="button" onClick={copyIn}>Copy opt-in names for the draw</button>
            </div>

            <h3>Who hasn't responded?</h3>
            <p className="small">Paste the staff list, one name or email per line. Emails match exactly; names are matched ignoring capitals.</p>
            <textarea value={roster} onChange={(e) => setRoster(e.target.value)} placeholder="One staff name or email per line" />
            <div className="row">
              <button className="btn2" type="button" onClick={saveRoster}>Save staff list</button>
              <span className="small" role="status">{note}</span>
            </div>
            {pending && (
              <ul className="pending">
                {pending.length ? pending.map((n) => <li key={n}>{n}</li>) : <li>Everyone has responded 🎉</li>}
              </ul>
            )}
          </div>
        )}
      </section>
    </>
  );
}
