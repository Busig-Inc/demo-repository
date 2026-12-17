(function () {
  'use strict';
  var KEYS = ['tasks', 'stories', 'time', 'log', 'config'];
  function connect(config, hooks) {
    hooks = hooks || {};
    var state = { tasks: {}, stories: {}, time: {}, log: {}, config: {} }, revision = -1, canImport = false;
    var token = '', online = false, ready = false, queue = Promise.resolve(), polling = null, stopped = false, lastConfigCheck = 0;
    var listeners = {}, previous = {}, expiryTimer;
    KEYS.forEach(function (key) { listeners[key] = []; });
    function status(value) {
      var changed = value !== online; online = value;
      if (hooks.status) hooks.status(value, changed);
    }
    function doc(id, value) { return { id: id, exists: value !== undefined, data: function () { return value; }, metadata: { fromCache: !online, hasPendingWrites: false } }; }
    function snapshot(key) {
      if (key === 'config') return doc('main', Object.keys(state.config).length ? state.config : undefined);
      var values = state[key], docs = Object.keys(values).map(function (id) { return doc(id, values[id]); });
      if (key === 'log') docs.sort(function (a, b) { return (b.data().ts || 0) - (a.data().ts || 0); });
      var changes = docs.filter(function (d) { return previous[key] && previous[key][d.id] !== JSON.stringify(d.data()); }).map(function (d) { return { type: previous[key][d.id] ? 'modified' : 'added', doc: d }; });
      return { docs: docs, size: docs.length, empty: !docs.length, docChanges: function () { return changes; }, metadata: { fromCache: !online, hasPendingWrites: false } };
    }
    function emit() {
      KEYS.forEach(function (key) {
        var snap = snapshot(key);
        listeners[key].forEach(function (entry) { entry.cb(snap); });
        if (key !== 'config') previous[key] = Object.fromEntries(Object.keys(state[key]).map(function (id) { return [id, JSON.stringify(state[key][id])]; }));
      });
    }
    function clearSession() {
      clearTimeout(expiryTimer);
      token = '';
      state.log = {};
      previous.log = {};
      listeners.log.forEach(function (entry) { entry.cb(snapshot('log')); });
    }
    function expire() {
      clearSession();
      if (hooks.expired) hooks.expired();
    }
    function cachePublicState() {
      try { localStorage.setItem('baf-shared-cache-v1', JSON.stringify({ revision: revision, state: Object.assign({}, state, { log: {} }) })); }
      catch (_) { try { localStorage.removeItem('baf-shared-cache-v1'); } catch (_) {} }
    }
    function apply(result, session) {
      if (session !== token) return;
      if (typeof result.canImport === 'boolean') canImport = result.canImport;
      if (result.state && result.revision >= revision) {
        state = result.state; state.log = token ? result.history || {} : {};
        revision = result.revision; ready = true;
        cachePublicState();
        emit();
      }
      return result;
    }
    async function refreshEndpoint() {
      if (!config.configUrl || Date.now() - lastConfigCheck < 15000) return;
      lastConfigCheck = Date.now();
      try {
        var response = await fetch(config.configUrl + '?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(10000) });
        var next = await response.json();
        if (next.enabled && /^https:\/\//.test(next.endpoint)) { config.endpoint = next.endpoint; try { localStorage.setItem('baf-shared-config-v1', JSON.stringify(config)); } catch (_) {} }
      } catch (_) {}
    }
    async function request(body) {
      try {
        var response = await fetch(config.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25000), cache: 'no-store', credentials: 'omit' });
        if (!response.ok) throw new Error('Нет связи с общей базой.');
        var result = await response.json();
        if (!result.ok) {
          var error = new Error(result.error || 'Не удалось сохранить правку.'); error.code = result.code;
          if (result.code === 'AUTH' && body.token && body.token === token) expire();
          if (result.code === 'UNAVAILABLE') status(false);
          throw error;
        }
        status(true); return result;
      } catch (error) {
        if (!error.code || error.code === 'UNAVAILABLE') { status(false); refreshEndpoint(); }
        throw error;
      }
    }
    async function refresh() {
      if (polling) return polling;
      var session = token;
      polling = request({ action: 'read', revision: revision, token: session }).then(function (result) { return apply(result, session); });
      try { return await polling; } finally { polling = null; }
    }
    function batch(ops, action) {
      var requestId = crypto.randomUUID(), session = token;
      var next = queue.then(async function () {
        if (!token || token !== session) { var err = new Error('Войдите как Даниил по паролю.'); err.code = 'AUTH'; throw err; }
        if (!online) throw new Error('Нет связи с общей базой. Правка не сохранена.');
        try { return apply(await request({ action: action || 'write', token: token, revision: revision, requestId: requestId, ops: ops }), session); }
        catch (error) { if (error.code === 'CONFLICT') await refresh(); emit(); throw error; }
      });
      queue = next.catch(function () {}); return next;
    }
    function listen(key, cb, error) {
      var entry = { cb: cb, error: error }; listeners[key].push(entry);
      if (ready) setTimeout(function () { if (!stopped) cb(snapshot(key)); }, 0);
      return function () { listeners[key] = listeners[key].filter(function (value) { return value !== entry; }); };
    }
    function ref(path) {
      var parts = path.split('/'), key = parts[0], id = parts[1];
      return {
        onSnapshot: function (cb, error) { return listen(key, cb, error); },
        set: function (value) { return batch([{ type: 'set', collection: key, id: id, value: value }]); },
        update: function (value) { return batch([{ type: 'update', collection: key, id: id, value: value }]); },
        delete: function () { return batch([{ type: 'delete', collection: key, id: id }]); },
      };
    }
    function collection(key) {
      var q = { orderBy: function () { return q; }, limit: function () { return q; }, where: function () { return q; },
        onSnapshot: function (cb, error) { return listen(key, cb, error); },
        get: async function () { await refresh(); return snapshot(key); },
        add: function (value) { return batch([{ type: 'set', collection: key, id: 'n' + crypto.randomUUID().replace(/-/g, ''), value: value }]); },
      }; return q;
    }
    try {
      var cached = JSON.parse(localStorage.getItem('baf-shared-cache-v1'));
      if (cached && cached.state) {
        state = cached.state; state.log = {}; revision = cached.revision; ready = true;
        cachePublicState();
      }
    } catch (_) {}
    async function poll() {
      if (stopped) return;
      try { await refresh(); } catch (_) {}
      if (!stopped) setTimeout(poll, document.hidden ? 15000 : (config.pollMs || 3000));
    }
    setTimeout(poll, 0);
    window.addEventListener('focus', function () { refresh().catch(function () {}); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh().catch(function () {}); });
    return {
      __shared: true, collection: collection, doc: ref, batch: batch, refresh: refresh,
      get online() { return online; }, get hasSession() { return !!token; }, get revision() { return revision; },
      get canImport() { return canImport; },
      login: async function (pin) {
        var result = await request({ action: 'login', pin: pin });
        clearTimeout(expiryTimer);
        token = result.token;
        expiryTimer = setTimeout(expire, Math.max(0, result.expires - Date.now()));
        apply(result, token);
        return true;
      },
      logout: function () { var old = token; clearSession(); if (old) request({ action: 'logout', token: old }).catch(function () {}); },
      importLocal: function (ops) { return batch(ops, 'import'); },
      close: function () { stopped = true; clearSession(); },
    };
  }
  window.BacklogShared = { connect: connect };
})();
