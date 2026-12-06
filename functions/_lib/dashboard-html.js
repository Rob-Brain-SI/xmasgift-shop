function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function num(value) {
  return new Intl.NumberFormat("de-DE").format(Number(value || 0));
}

function filterLabel(filter) {
  return ({
    human: "Human only (default)",
    all: "All classifications",
    bot: "Bot only",
    test: "Test only",
    duplicate: "Duplicates only",
    unclassified: "Unclassified (legacy) only",
  })[filter] || filter;
}

function filterLinks(current) {
  const opts = [
    ["human", "Human"],
    ["all", "All"],
    ["bot", "Bot"],
    ["test", "Test"],
    ["duplicate", "Duplicate"],
    ["unclassified", "Unclassified"],
  ];
  return opts
    .map(([id, label]) => {
      const href = id === "human" ? "/stats/" : "/stats/?clicks=" + id;
      const on = current === id ? " class=\"on\"" : "";
      return `<a${on} href="${href}">${label}</a>`;
    })
    .join(" · ");
}

function classTable(c) {
  const rows = [
    ["Human", c.human],
    ["Bot", c.bot],
    ["Test", c.test],
    ["Duplicate", c.duplicate],
    ["Unclassified (legacy)", c.unclassified],
    ["Total", c.total],
    ["No referrer (direct/app), all classes", c.no_referrer],
    ["No referrer, human only", c.no_referrer_human],
  ];
  return rows
    .map(([label, n]) => `<tr><td>${esc(label)}</td><td class="n">${num(n)}</td></tr>`)
    .join("");
}

const STATUS_CLASS = {
  live: "ok",
  applied: "wait",
  blocked: "block",
  account: "idle",
};

export function renderDashboard(data) {
  const { generatedAt, timezone, today, totals, days, shops, programs, statusLabels, visitorsNote, clicksNote } = data;

  const clickFilter = data.clickFilter || "human";
  const classes = data.classification || {};
  const last7 = classes.last7 || {};
  const allC = classes.all || {};
  const todayC = classes.today || {};

  const dayRows = days
    .map(
      (d) => `<tr>
        <td>${esc(d.day)}</td>
        <td class="n">${num(d.visits)}</td>
        <td class="n">${num(d.bot_visits)}</td>
        <td class="n">${num(d.pageviews)}</td>
        <td class="n">${num(d.clicks)}</td>
        <td class="n">${num(d.no_referrer)}</td>
      </tr>`
    )
    .join("");

  const shopRows = shops
    .map(
      (s) => `<tr>
        <td>${esc(s.name || s.shop)}</td>
        <td class="n">${num(s.today)}</td>
        <td class="n">${num(s.total)}</td>
      </tr>`
    )
    .join("");

  const shopDayHead = days
    .slice(0, 14)
    .map((d) => `<th>${esc(d.day.slice(5))}</th>`)
    .join("");
  const shopDayRows = shops
    .map((s) => {
      const cells = days
        .slice(0, 14)
        .map((d) => `<td class="n">${s.byDay && s.byDay[d.day] ? num(s.byDay[d.day]) : "–"}</td>`)
        .join("");
      return `<tr><td>${esc(s.name || s.shop)}</td>${cells}</tr>`;
    })
    .join("");

  const programCards = programs
    .map((p) => {
      const cls = STATUS_CLASS[p.status] || "idle";
      const label = statusLabels[p.status] || p.status;
      return `<article class="prog">
        <header>
          <h3>${esc(p.name)}</h3>
          <span class="pill ${cls}">${esc(label)}</span>
        </header>
        <p class="net">${esc(p.network)}</p>
        <p>${esc(p.detail)}</p>
      </article>`;
    })
    .join("");

  const sourceRows = (data.sources || [])
    .map(
      (s) => `<tr>
        <td><code>${esc(s.src)}</code></td>
        <td class="n">${num(s.visitsToday)}</td>
        <td class="n">${num(s.clicksToday)}</td>
        <td class="n">${num(s.visits)}</td>
        <td class="n">${num(s.clicks)}</td>
      </tr>`
    )
    .join("");

  const sourceDayRows = (data.sourceDays || [])
    .slice(0, 60)
    .map(
      (s) => `<tr>
        <td>${esc(s.day)}</td>
        <td><code>${esc(s.src)}</code></td>
        <td class="n">${num(s.visits)}</td>
        <td class="n">${num(s.clicks)}</td>
      </tr>`
    )
    .join("");

  const slugRows = (data.slugs || [])
    .slice(0, 40)
    .map(
      (s) => `<tr>
        <td><code>/go/${esc(s.slug)}/</code></td>
        <td>${esc(s.shop)}</td>
        <td class="n">${num(s.today)}</td>
        <td class="n">${num(s.total)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow, noarchive">
  <meta name="referrer" content="no-referrer">
  <title>Statistics – xmasgift.shop</title>
  <link rel="stylesheet" href="/_astro/about.5YaoovdA.css">
  <style>
    :root { color-scheme: light; }
    body.stats {
      margin: 0;
      background: var(--cream);
      color: var(--ink);
      font-family: var(--sans);
    }
    .stats-wrap { width: min(920px, calc(100% - 32px)); margin: 0 auto; padding: 24px 0 64px; }
    header.top { margin-bottom: 20px; }
    header.top p.kicker {
      font: 600 .85rem/1 var(--sans);
      letter-spacing: .08em;
      text-transform: uppercase;
      color: var(--red-dark);
      margin: 0 0 6px;
    }
    header.top h1 {
      font-family: var(--serif);
      font-size: clamp(1.8rem, 6vw, 2.4rem);
      margin: 0 0 8px;
      color: var(--red-dark);
    }
    header.top .meta { color: var(--muted); margin: 0; font-size: .95rem; }
    .grid { display: grid; gap: 12px; grid-template-columns: 1fr; }
    @media (min-width: 640px) { .grid.kpis { grid-template-columns: repeat(3, 1fr); } }
    .card {
      background: var(--paper);
      border: 1px solid var(--gold-light);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 16px 18px 18px;
    }
    .card h2 { font-family: var(--serif); font-size: 1.15rem; margin: 0 0 10px; color: var(--green-dark); }
    .kpi .label { margin: 0; color: var(--muted); font-size: .9rem; }
    .kpi .value {
      font-family: var(--serif);
      font-size: 2.2rem;
      line-height: 1.1;
      margin: 4px 0 0;
      color: var(--red-dark);
    }
    .kpi .sub { margin: 6px 0 0; color: var(--muted); font-size: .85rem; }
    .note, .warn {
      font-size: .92rem;
      line-height: 1.45;
      color: var(--muted);
      margin: 0 0 14px;
    }
    .warn { color: var(--red-dark); }
    .table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; margin: 0 -4px; }
    table { width: 100%; border-collapse: collapse; font-size: .92rem; min-width: 420px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--gold-light); vertical-align: top; }
    th { font-size: .78rem; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); }
    td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
    code { font-size: .82rem; }
    .progs { display: grid; gap: 12px; }
    @media (min-width: 700px) { .progs { grid-template-columns: 1fr 1fr; } }
    .prog header { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .prog h3 { font-family: var(--serif); margin: 0; font-size: 1.15rem; }
    .prog .net { margin: 2px 0 8px; color: var(--muted); font-size: .85rem; }
    .prog p { margin: 0; }
    .pill {
      flex: 0 0 auto;
      font: 700 .72rem/1 var(--sans);
      letter-spacing: .04em;
      text-transform: uppercase;
      padding: 5px 8px;
      border-radius: 999px;
      border: 1px solid transparent;
    }
    .pill.ok { background: #e7f6ec; color: var(--green-dark); }
    .pill.wait { background: var(--gold-light); color: #5c4a12; }
    .pill.block { background: #f8e4e4; color: var(--red-dark); }
    .pill.idle { background: #eee8de; color: var(--muted); }
    footer.foot { margin-top: 28px; color: var(--muted); font-size: .85rem; }
    a.logout { color: var(--red-dark); }
    .toggles { font-size: .95rem; margin: 0 0 12px; }
    .toggles a { color: var(--red-dark); }
    .toggles a.on { font-weight: 700; text-decoration: none; color: var(--ink); }
    .class-grid { display: grid; gap: 12px; }
    @media (min-width: 700px) { .class-grid { grid-template-columns: 1fr 1fr 1fr; } }
  </style>
</head>
<body class="stats">
  <div class="stats-wrap">
    <header class="top">
      <p class="kicker">Private · not linked in public navigation</p>
      <h1>Statistics</h1>
      <p class="meta">As of ${esc(generatedAt)} · Time zone ${esc(timezone)} (Madrid, CET/CEST) · <a class="logout" href="/stats/?logout=1">Log out</a></p>
    </header>

    <section class="grid kpis" aria-label="Today and totals">
      <article class="card kpi">
        <p class="label">Human visitors today</p>
        <p class="value">${num(today.visits)}</p>
        <p class="sub">${num(today.bot_visits || 0)} bot visits · ${num(today.pageviews)} page views (human) · last 7 days: ${num(((data.visitors || {}).last7 || {}).human || 0)} human, ${num(((data.visitors || {}).last7 || {}).bot || 0)} bot</p>
      </article>
      <article class="card kpi">
        <p class="label">Clicks today (${esc(filterLabel(clickFilter))})</p>
        <p class="value">${num(today.clicks)}</p>
        <p class="sub">${num(today.no_referrer || 0)} direct/app in this view · human today ${num(todayC.human || 0)}</p>
      </article>
      <article class="card kpi">
        <p class="label">Clicks in this view</p>
        <p class="value">${num(totals.clicks)}</p>
        <p class="sub">${num(totals.visits)} human / ${num(totals.bot_visits || 0)} bot visitors in this time series</p>
      </article>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Click classification</h2>
      <p class="note">${esc(clicksNote)}</p>
      <p class="toggles">View: ${filterLinks(clickFilter)} — currently <strong>${esc(filterLabel(clickFilter))}</strong></p>
      <div class="class-grid">
        <div>
          <h2>Today</h2>
          <div class="table-wrap"><table><tbody>${classTable(todayC)}</tbody></table></div>
        </div>
        <div>
          <h2>Last 7 days (${esc(timezone)})</h2>
          <div class="table-wrap"><table><tbody>${classTable(last7)}</tbody></table></div>
        </div>
        <div>
          <h2>All recorded events</h2>
          <div class="table-wrap"><table><tbody>${classTable(allC)}</tbody></table></div>
        </div>
      </div>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Visitors and clicks by day</h2>
      <p class="note">${esc(visitorsNote)}</p>
      <p class="toggles">Click column follows the view above: ${filterLinks(clickFilter)}</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th class="n">Human visitors</th>
              <th class="n">Bot visitors</th>
              <th class="n">Page views (human)</th>
              <th class="n">Clicks (this view)</th>
              <th class="n">Direct/app (this view)</th>
            </tr>
          </thead>
          <tbody>
            ${dayRows || `<tr><td colspan="6">No days recorded yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Sources / campaigns</h2>
      <p class="note">${esc(data.sourcesNote || "")}</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Source</th>
              <th class="n">Visits today</th>
              <th class="n">Clicks today</th>
              <th class="n">Visits total</th>
              <th class="n">Clicks total</th>
            </tr>
          </thead>
          <tbody>
            ${sourceRows || `<tr><td colspan="5">No visits with ?src=… yet.</td></tr>`}
          </tbody>
        </table>
      </div>
      <h2 style="margin-top:18px">Visits and clicks by source and day</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Source</th>
              <th class="n">Visits</th>
              <th class="n">Clicks</th>
            </tr>
          </thead>
          <tbody>
            ${sourceDayRows || `<tr><td colspan="4">No days recorded yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Clicks by shop</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Shop</th>
              <th class="n">Today</th>
              <th class="n">Total</th>
            </tr>
          </thead>
          <tbody>
            ${shopRows || `<tr><td colspan="3">No clicks yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Clicks by shop and day</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Shop</th>
              ${shopDayHead}
            </tr>
          </thead>
          <tbody>
            ${shopDayRows || `<tr><td>No clicks yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card" style="margin-top:16px">
      <h2>Individual links</h2>
      <p class="note">The 40 most-clicked /go/ slugs in the current view (default: human only). Unclassified legacy clicks appear only in the Unclassified or All view.</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Link</th>
              <th>Shop</th>
              <th class="n">Today</th>
              <th class="n">Total</th>
            </tr>
          </thead>
          <tbody>
            ${slugRows || `<tr><td colspan="4">No clicks on individual links yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>

    <section style="margin-top:16px">
      <div class="card">
        <h2>Programs and status</h2>
        <p class="note">Orders and commissions are not shown here. Those figures come only from each network’s own dashboard (UpPromote, Zazzle, ShopMy, Social Snowball, and others). We do not invent revenue or commission numbers.</p>
        <div class="progs">${programCards}</div>
      </div>
    </section>

    <footer class="foot">
      <p>xmasgift.shop · For the operator only. This page is not in the public navigation and is not indexed.</p>
    </footer>
  </div>
</body>
</html>`;
}

export function renderLogin({ error } = {}) {
  const errorHtml = error
    ? `<p class="err" role="alert">${esc(error)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow, noarchive">
  <meta name="referrer" content="no-referrer">
  <title>Log in – Statistics – xmasgift.shop</title>
  <link rel="stylesheet" href="/_astro/about.5YaoovdA.css">
  <style>
    :root { color-scheme: light; }
    body.stats {
      margin: 0;
      background: var(--cream);
      color: var(--ink);
      font-family: var(--sans);
    }
    .stats-wrap { width: min(440px, calc(100% - 32px)); margin: 0 auto; padding: 24px 0 64px; }
    header.top { margin-bottom: 20px; }
    header.top p.kicker {
      font: 600 .85rem/1 var(--sans);
      letter-spacing: .08em;
      text-transform: uppercase;
      color: var(--red-dark);
      margin: 0 0 6px;
    }
    header.top h1 {
      font-family: var(--serif);
      font-size: clamp(1.8rem, 6vw, 2.4rem);
      margin: 0 0 8px;
      color: var(--red-dark);
    }
    header.top .meta { color: var(--muted); margin: 0; font-size: .95rem; }
    .card {
      background: var(--paper);
      border: 1px solid var(--gold-light);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 18px 18px 20px;
    }
    .login-form label {
      display: block;
      font-weight: 700;
      margin: 0 0 8px;
    }
    .login-form input[type=password] {
      display: block;
      width: 100%;
      min-height: 52px;
      margin: 0 0 16px;
      padding: 10px 14px;
      font: 1.08rem var(--sans);
      color: var(--ink);
      background: #fff;
      border: 2px solid #BFA98C;
      border-radius: 10px;
    }
    .login-form .btn { width: 100%; }
    .err {
      margin: 0 0 14px;
      color: var(--red-dark);
      font-weight: 600;
    }
    footer.foot { margin-top: 28px; color: var(--muted); font-size: .85rem; }
  </style>
</head>
<body class="stats">
  <div class="stats-wrap">
    <header class="top">
      <p class="kicker">Private · not linked in public navigation</p>
      <h1>Statistics</h1>
      <p class="meta">Enter the password to open the dashboard.</p>
    </header>
    <section class="card">
      ${errorHtml}
      <form class="login-form" method="post" action="/stats/">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
        <button class="btn btn-red" type="submit">Log in</button>
      </form>
    </section>
    <footer class="foot">
      <p>xmasgift.shop · For the operator only. This page is not in the public navigation and is not indexed.</p>
    </footer>
  </div>
</body>
</html>`;
}
