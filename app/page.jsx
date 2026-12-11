'use client';
import { useEffect, useState } from 'react';
import { Snow, Lights } from './Festive';
import { sb } from '../lib/supabaseBrowser';

export default function Home() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [wish, setWish] = useState('');
  const [ok, setOk] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [mine, setMine] = useState(null);
  const [people, setPeople] = useState(null);

  const auth = () => ({ Authorization: 'Bearer ' + (session?.access_token || '') });

  async function loadPeople() {
    try {
      const r = await fetch('/api/pledged', { cache: 'no-store' });
      const j = await r.json();
      setPeople(j.people || []);
    } catch { setPeople([]); }
  }

  useEffect(() => {
    const client = sb();
    client.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = client.auth.onAuthStateChange((_e, s) => setSession(s || null));
    loadPeople();
    const t = setInterval(loadPeople, 30000);
    return () => { clearInterval(t); sub.subscription.unsubscribe(); };
  }, []);

  // Once signed in, fetch this person's own answer (works on any device)
  useEffect(() => {
    if (!session) { setMine(null); return; }
    fetch('/api/me', { headers: auth(), cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => setMine(j.response || null))
      .catch(() => {});
  }, [session?.access_token]);

  async function sendLink(e) {
    e.preventDefault();
    setMsg('');
    const em = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) { setMsg('Please enter a valid email address.'); return; }
    setBusy(true);
    const { error } = await sb().auth.signInWithOtp({ email: em, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) setMsg(/rate/i.test(error.message) ? 'Too many sign-in emails just now. Please wait a minute and try again.' : "Couldn't send the link. Check the address and try again.");
    else setSent(true);
  }

  async function respond(choice) {
    setMsg('');
    const n = name.trim();
    if (!n) { setMsg(choice === 'in' ? 'Santa needs your name!' : 'Please enter your name first, so the organiser can tick you off.'); return; }
    if (choice === 'in' && !ok) { setMsg('Please tick the gift pledge to join.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/respond', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...auth() },
        body: JSON.stringify({ name: n, choice, wish }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Could not save. Please try again.');
      setMine({ name: n, choice, wish: choice === 'in' ? wish.trim() : '' });
      loadPeople();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }

  function change() {
    setName(mine?.name || ''); setWish(mine?.wish || ''); setOk(mine?.choice === 'in'); setMine(null);
  }

  async function signOut() { await sb().auth.signOut(); setSent(false); setMine(null); }

  const who = session && (
    <p className="note">Signed in as {session.user.email} · <button className="out" type="button" onClick={signOut}>Sign out</button></p>
  );

  let card;
  if (session === undefined) {
    card = <section className="card"><p>Loading…</p></section>;
  } else if (!session) {
    card = (
      <section className="card" aria-labelledby="sh">
        <h2 id="sh">Sign in to answer</h2>
        {sent ? (
          <>
            <p>Check your inbox at <b>{email.trim()}</b> and tap the sign-in link. It opens this page, ready for your answer.</p>
            <div className="row"><button className="out" type="button" onClick={() => setSent(false)}>Use a different email</button></div>
          </>
        ) : (
          <form noValidate onSubmit={sendLink}>
            <label htmlFor="em">Work email</label>
            <input type="email" id="em" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="row"><button className="go" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button></div>
            <p className="msg" role="status">{msg}</p>
            <p className="note">One answer per email address, on any device.</p>
          </form>
        )}
      </section>
    );
  } else if (mine) {
    card = (
      <section className="card done">
        <h2>{mine.choice === 'in' ? "You're in 🎄" : 'Noted, quietly'}</h2>
        <p>{mine.choice === 'in' ? `Thanks, ${mine.name}. See you on 18 Dec, gift in hand.` : `Thanks, ${mine.name}. Change your mind anytime.`}</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="out" type="button" onClick={change}>Change my answer</button>
        </div>
        {who}
      </section>
    );
  } else {
    card = (
      <section className="card" aria-labelledby="fh">
        <h2 id="fh">Your answer</h2>
        <form noValidate onSubmit={(e) => { e.preventDefault(); respond('in'); }}>
          <label htmlFor="nm">Full name</label>
          <input type="text" id="nm" maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <label htmlFor="wish">Gift hint <small>(optional)</small></label>
          <textarea id="wish" maxLength={200} value={wish} onChange={(e) => setWish(e.target.value)} />
          <label className="pledge" htmlFor="ok">
            <input type="checkbox" id="ok" checked={ok} onChange={(e) => setOk(e.target.checked)} />
            I'll buy a gift for the name I draw and bring it on 18 Dec.
          </label>
          <div className="row">
            <button className="go" type="submit" disabled={!ok || busy}>{busy ? 'Wrapping…' : 'Count me in'}</button>
            <button className="out" type="button" disabled={busy} onClick={() => {
              if (!name.trim()) { setMsg('Please enter your name first, so the organiser can tick you off.'); return; }
              setMsg(''); setDialog(true);
            }}>I'll sit this one out</button>
          </div>
          <p className="msg" role="status">{msg}</p>
          <p className="note">Opt-outs are seen only by the organiser.</p>
          {who}
        </form>
      </section>
    );
  }

  return (
    <>
      <Snow />
      <header>
        <p className="org">Q-Sourcing Uganda staff</p>
        <h1>Secret Santa</h1>
        <Lights />
        <p className="promise">To join, you should be <b>willing to buy a gift</b>.</p>
        <p className="sub">Please respond, in or out.</p>
        <div className="info">
          <div><span>Exchange</span><b>Fri, 18 Dec</b></div>
          <div><span>Budget</span><b>Open</b></div>
        </div>
        <div className="terms"><b>The deal:</b> opt in, give a gift, receive a gift.</div>
      </header>

      <main>{card}</main>

      <section className="list" aria-labelledby="lh">
        <h2 id="lh">Who's in</h2>
        <p className="tally">{people?.length ? <><b>{people.length}</b> pledged so far</> : ''}</p>
        <ul className="people">
          {people === null ? <li><span>Loading…</span></li>
            : people.length === 0 ? <li><b>No one yet</b><span>Be the first.</span></li>
            : people.map((p, i) => <li key={i}><b>🎁 {p.name}</b>{p.wish ? <span>{p.wish}</span> : null}</li>)}
        </ul>
      </section>

      {dialog && (
        <div className="dlg" role="dialog" aria-modal="true" aria-labelledby="dh" onKeyDown={(e) => e.key === 'Escape' && setDialog(false)}>
          <div className="box">
            <h2 id="dh">Really?</h2>
            <p>Only the organiser will know.<br />Somewhere, a reindeer sighs.</p>
            <div className="row">
              <button className="go" type="button" autoFocus onClick={() => { setDialog(false); setOk(true); }}>Fine, I'm in</button>
              <button className="out" type="button" onClick={() => { setDialog(false); respond('out'); }}>Opt me out</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
