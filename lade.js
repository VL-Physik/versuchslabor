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
  }
  load();
})();
