/* Digitales Versuchslabor – Lader für ein Experiment.
   © 2026 Alaa Hammoud. Alle Rechte vorbehalten.
   Die Simulation liegt geschützt im Online-Speicher und wird erst nach Prüfung von Lehrkraft-Anmeldung
   oder Klassencode geladen. Danach ersetzt sie diese Seite (Adresse bleibt gleich). */
(function () {
  'use strict';
  var C = window.VL_CONFIG, LAB = '../../';
  var parts = location.pathname.replace(/\/+$/, '').split('/');
  var ID = decodeURIComponent(parts[parts.length - 1] || '');
  var q = new URLSearchParams(location.search);
  var KL = (q.get('klasse') || '').trim().slice(0, 30);
  var wantTeacher = /lehrer/i.test(location.hash);
  var TKEY = 'vl-lehrer-sitzung';
  var msg = function (t, link) {
    var m = document.getElementById('msg'); if (!m) return; var sp = document.querySelector('.s'); if (sp) sp.style.display = 'none';
    m.textContent = t;
    if (link) { var a = document.createElement('a'); a.href = LAB + (KL ? '?klasse=' + encodeURIComponent(KL) : ''); a.textContent = link; m.appendChild(document.createElement('br')); m.appendChild(a); }
  };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var token = null; try { token = JSON.parse(get(TKEY) || 'null'); } catch (e) {}
  var code = KL ? (get('vl-zugang-' + KL) || '') : '';

  function rpc(body, tok) {
    var h = { apikey: C.key, 'Content-Type': 'application/json' };
    if (tok) h.Authorization = 'Bearer ' + tok;
    return fetch(C.url + '/rest/v1/rpc/lade_experiment', { method: 'POST', headers: h, body: JSON.stringify(body), cache: 'no-store' });
  }
  function refresh() {
    if (!token || !token.refresh_token) return Promise.resolve(false);
    return fetch(C.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: token.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return false;
        token = { access_token: j.access_token, refresh_token: j.refresh_token, email: j.user && j.user.email };
        try { localStorage.setItem(TKEY, JSON.stringify(token)); } catch (e) {}
        return true;
      }).catch(function () { return false; });
  }
  function load() {
    var asTeacher = !!(token && token.access_token && (wantTeacher || !code));
    if (!asTeacher && !(KL && code)) { location.replace(LAB + (KL ? '?klasse=' + encodeURIComponent(KL) : '')); return; }
    var body = asTeacher ? { p_id: ID } : { p_id: ID, p_klasse: KL, p_code: code };
    return rpc(body, asTeacher ? token.access_token : null).then(function (r) {
      if (r.status === 401 && asTeacher) return refresh().then(function (ok) { if (ok) return load(); token = null; return load(); });
      if (!r.ok) throw new Error(r.status);
      return r.text().then(function (x) { show(x ? JSON.parse(x) : null, asTeacher); });
    }).catch(function () { msg('Keine Verbindung zum Online-Speicher. Bitte prüfe die Internetverbindung und lade die Seite neu.'); });
  }
  function show(d, asTeacher) {
    if (!d) { msg('Der Zugangscode stimmt nicht mehr. Bitte melde dich im Versuchslabor neu an.', 'Zum Versuchslabor'); return; }
    if (d.stufe === 'entfernt') { msg('Dieses Experiment ist für deine Klasse gerade nicht freigegeben.', 'Zum Versuchslabor'); return; }
    if (!d.html) { msg(asTeacher ? 'Für dieses Experiment wurde noch keine Simulation hochgeladen.' : 'Dieses Experiment ist noch nicht verfügbar.', 'Zum Versuchslabor'); return; }
    var s = d.schule || {};
    window.VL_CTX = { id: ID, klasse: KL, stufe: d.stufe, lehrkraft: asTeacher, lab: new URL(LAB, location.href).href,
      sprache: s.sprache || 'de', lehrplan: s.lehrplan || 'de', stromrichtung: s.stromrichtung || 'elektronen', schule: s.name || '', logo: s.logo || '' };
    document.open(); document.write(d.html); document.close();
    if (asTeacher && d.kommentar) kommentar(d);
  }
  // Didaktischer Kommentar: nur in der Lehreransicht, als Knopf in der Lehrerleiste (sonst unten rechts)
  function kommentar(d) {
    var txt = (d.kommentar[window.VL_CTX.sprache] || d.kommentar.de || ''), lab = window.VL_CTX.sprache === 'en' ? ['Teaching notes', 'Save as PDF', 'Close'] : ['Didaktischer Kommentar', 'Als PDF speichern', 'Schließen'];
    var titel = d.titel ? (d.titel[window.VL_CTX.sprache] || d.titel.de || '') : '';
    function setup() {
      if (document.getElementById('vlkBtn')) return;
      var st = document.createElement('style');
      st.textContent = '#vlkDlg{position:fixed;inset:0;z-index:2147483000;background:rgba(10,24,20,.6);display:none;place-items:center;padding:16px;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;color:#15253f}' +
        '#vlkDlg.on{display:grid}#vlkDlg .k{background:#fff;border-radius:20px;max-width:760px;width:100%;max-height:calc(100vh - 32px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.35)}' +
        '#vlkDlg header{padding:18px 22px 12px;border-bottom:1.5px solid #d5dfd8}#vlkDlg header small{color:#b8662f;font-weight:700}#vlkDlg header h3{margin:2px 0 0;font-size:22px}' +
        '#vlkDlg .b{overflow:auto;padding:4px 22px 18px}#vlkDlg .b h2{font-size:19px;margin:20px 0 8px}#vlkDlg .b ul{padding-left:22px;margin:6px 0}#vlkDlg .b li{margin:4px 0}#vlkDlg .b p{margin:8px 0}' +
        '#vlkDlg table{width:100%;border-collapse:collapse;margin:8px 0;font-size:15px}#vlkDlg th,#vlkDlg td{border:1px solid #d5dfd8;padding:7px 9px;text-align:left;vertical-align:top}#vlkDlg th{background:#f3f6f4;text-transform:none;letter-spacing:normal;font-size:15px;font-weight:700;color:#15253f}#vlkDlg td{color:#15253f;font-size:15px}' +
        '#vlkDlg .r{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:12px 22px;border-top:1.5px solid #d5dfd8}#vlkDlg .r button{min-height:44px;padding:0 18px;border-radius:12px;border:1.5px solid #d5dfd8;background:#fff;font:700 16px system-ui,sans-serif;color:#15253f;cursor:pointer}#vlkDlg .r .p{background:#1f6b52;border-color:#1f6b52;color:#fff}' +
        '#vlkBtn.fix{position:fixed;right:16px;bottom:16px;z-index:2147482999;min-height:44px;padding:0 18px;border-radius:999px;border:0;background:#15253f;color:#fff;font:700 15px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}' +
        '@media print{body.vlk>*:not(#vlkDlg){display:none!important}body.vlk #vlkDlg{position:static;display:block;background:none;padding:0}body.vlk #vlkDlg .k{max-height:none;box-shadow:none;max-width:none}body.vlk #vlkDlg .b{overflow:visible}body.vlk #vlkDlg .r{display:none}}';
      document.head.appendChild(st);
      var dlg = document.createElement('div'); dlg.id = 'vlkDlg';
      dlg.innerHTML = '<div class="k" role="dialog" aria-label="' + lab[0] + '"><header><small></small><h3></h3></header><div class="b"></div><div class="r"><button type="button" class="pr"></button><button type="button" class="p cl"></button></div></div>';
      dlg.querySelector('small').textContent = lab[0]; dlg.querySelector('h3').textContent = titel; dlg.querySelector('.b').innerHTML = txt;
      dlg.querySelector('.pr').textContent = lab[1]; dlg.querySelector('.cl').textContent = lab[2];
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.cl')) dlg.classList.remove('on'); });
      dlg.querySelector('.pr').addEventListener('click', function () { var o = document.title; document.title = lab[0] + ' – ' + titel; document.body.classList.add('vlk'); window.print(); document.body.classList.remove('vlk'); document.title = o; });
      document.body.appendChild(dlg);
      var btn = document.createElement('button'); btn.type = 'button'; btn.id = 'vlkBtn'; btn.textContent = lab[0];
      btn.addEventListener('click', function () { dlg.querySelector('.b').scrollTop = 0; dlg.classList.add('on'); });
      var ref = document.getElementById('tOut');
      if (ref && ref.parentNode) ref.parentNode.insertBefore(btn, ref); else { btn.className = 'fix'; document.body.appendChild(btn); }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
  }
  load();
})();
