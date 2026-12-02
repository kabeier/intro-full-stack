// CRUD practice inside the slides: <div class="crudlab" data-lab="read|create|update|delete"></div>
// Students write the axios call; "Run" sends it to a fake Django that answers like the real
// task API (tested on l4-4: status codes, bodies, the missing-slash 500, 405, 401, DoesNotExist).
(() => {
  const TOKEN = 'Token 1a2b3c4d5e6f…'
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)))
  const show = (x) => (typeof x === 'string' ? JSON.stringify(x) : JSON.stringify(x, null, 1)?.replace(/\n\s*/g, ' ') ?? 'undefined')

  const LABS = {
    read: {
      app: 'Movie Night', icon: '🎬', blurb: 'A movie watchlist. The page shows whatever getMovies returns.',
      res: 'movies', model: 'Movie', field: 'title', fn: 'getMovies', args: [[]],
      seed: [{ id: 1, title: 'Inside Out', year: 2015 }, { id: 2, title: 'Spirited Away', year: 2001 }, { id: 3, title: 'Coco', year: 2017 }],
      django: `<span class="c"># urls.py</span>
path("api/v1/movies/", AllMovies.as_view()),

<span class="c"># views.py</span>
class AllMovies(UserView):
    <b>def get(self, request):</b>
        movies = request.user.movies.all()
        return Response(MovieSerializer(movies, many=True).data)`,
      contract: 'GET movies/ → 200 [ {id, title, year}, … ]',
      stub: `export const getMovies = async () => {
  let response = // ✏️ your axios call
  if (response.status === 200) {
    return response.data
  }
  alert(response.data)
  return []
}`,
      task: 'write the axios call on the ✏️ line',
      answer: `export const getMovies = async () => {
  let response = await api.get("movies/")
  if (response.status === 200) {
    return response.data
  }
  alert(response.data)
  return []
}`,
      hints: ['Same as getTasks: <code>api.get(…)</code>. Don\'t forget <code>await</code>.',
        'The path is what comes after <code>api/v1/</code> in urls.py: <code>"movies/"</code> (with the slash).'],
    },
    create: {
      app: 'Recipe Box', icon: '🍲', blurb: 'Save a recipe. The page adds whatever createRecipe returns.',
      res: 'recipes', model: 'Recipe', field: 'name', fn: 'createRecipe', args: [[{ name: 'Tacos' }], [{ name: 'Pancakes' }]],
      bad: [{ name: '' }], badOk: null, badText: 'a blank name (400)',
      seed: [{ id: 1, name: 'Pad Thai' }, { id: 2, name: 'Chili' }, { id: 3, name: 'Lentil Soup' }],
      django: `<span class="c"># urls.py</span>
path("api/v1/recipes/", AllRecipes.as_view()),

<span class="c"># views.py</span>
class AllRecipes(UserView):
    <b>def post(self, request):</b>
        data = request.data.copy()
        data['user'] = request.user.id
        ser = RecipeSerializer(data=data)
        if ser.is_valid():
            ser.save()
            return Response(ser.data, status=201)
        return Response(ser.errors, status=400)`,
      contract: 'POST recipes/ {name} → 201 {id, name, user} · bad data → 400',
      task: 'write the whole body: the request <b>and</b> the status check',
      stub: `export const createRecipe = async (recipeObj) => {
  // ✏️ 1. POST recipeObj to Django
  // ✏️ 2. 201? return the new recipe
  // ✏️ 3. anything else: alert Django's answer, return null
}`,
      answer: `export const createRecipe = async (recipeObj) => {
  let response = await api.post("recipes/", recipeObj)
  if (response.status === 201) {
    return response.data
  }
  alert(response.data)
  return null
}`,
      hints: ['Step 1 is like createTask: <code>let response = await api.post(path, body)</code>. The body is <code>recipeObj</code>.',
        'Step 2: <code>if (response.status === 201) { return response.data }</code>',
        'Step 3, after the if: <code>alert(response.data)</code> then <code>return null</code>. A hidden run sends a blank name, so Django says 400.'],
    },
    update: {
      app: 'Road Trip Playlist', icon: '🎵', blurb: 'Rename a song. If updateSong returns a song, the page calls updateSongInList with it.',
      res: 'songs', model: 'Song', field: 'title', fn: 'updateSong', args: [[{ id: 2, title: 'Night Drive (Live)' }], [{ id: 3, title: 'Rainy Day (Acoustic)' }]],
      bad: [{ id: 2, title: '' }], badOk: null, badText: 'a blank title (400)',
      state: 'songs', setter: 'setSongs', stateFn: 'updateSongInList',
      glue: (ret, args, g, seed) => { if (ret) g(ret) },
      expect: (seed, args) => seed.map((s) => (s.id === args[0].id ? { ...s, title: args[0].title } : s)),
      seed: [{ id: 1, title: 'Morning Coffee' }, { id: 2, title: 'Night Drive' }, { id: 3, title: 'Rainy Day' }],
      django: `<span class="c"># urls.py</span>
path("api/v1/songs/&lt;int:song_id&gt;/", ASong.as_view()),

<span class="c"># views.py</span>
class ASong(UserView):
    <b>def put(self, request, song_id):</b>
        song = request.user.songs.get(id=song_id)
        ser = SongSerializer(song, data=request.data.copy(), partial=True)
        if ser.is_valid():
            ser.save()
            return Response(ser.data)
        return Response(ser.errors, status=400)`,
      contract: 'PUT songs/&lt;id&gt;/ {title} → 200 {id, title, user} · bad data → 400',
      task: 'the request, the status check, <b>and</b> the page\'s state',
      stub: `// utilities.jsx
export const updateSong = async (songObj) => {
  // ✏️ 1. PUT songObj to that song's URL
  // ✏️ 2. 200? return the updated song
  // ✏️ 3. anything else: alert Django's answer, return null
}

// HomePage.jsx (songs is the page's state)
const updateSongInList = (editedSong) => {
  // ✏️ 4. setSongs: the same list, with editedSong
  //       swapped in (match by id)
}`,
      answer: `// utilities.jsx
export const updateSong = async (songObj) => {
  let response = await api.put(\`songs/\${songObj.id}/\`, songObj)
  if (response.status === 200) {
    return response.data
  }
  alert(response.data)
  return null
}

// HomePage.jsx (songs is the page's state)
const updateSongInList = (editedSong) => {
  setSongs(songs.map((song) =>
    song.id === editedSong.id ? editedSong : song))
}`,
      hints: ['Steps 1–3 are createRecipe again, but <code>api.put</code> and status <b>200</b>.',
        'The id goes <b>in the URL</b>: backticks and <code>\`songs/\${songObj.id}/\`</code>. The object is the body.',
        'Step 4 is HomePage\'s updateTask: <code>setSongs(songs.map((song) => ( … )))</code>',
        'Inside the map: <code>song.id === editedSong.id ? editedSong : song</code>'],
    },
    delete: {
      app: 'Pet Adoption', icon: '🐾', blurb: 'A pet found a home. If deletePet returns true, the page calls removePetFromList with that pet.',
      res: 'pets', model: 'Pet', field: 'name', fn: 'deletePet', args: [[3], [1]],
      bad: [99], badOk: false, badText: 'a pet that isn\'t there (500)',
      state: 'pets', setter: 'setPets', stateFn: 'removePetFromList',
      glue: (ret, args, g, seed) => { if (ret === true) g(clone(seed.find((p) => p.id === args[0]) || { id: args[0] })) },
      expect: (seed, args) => seed.filter((p) => p.id !== args[0]),
      seed: [{ id: 1, name: 'Rex' }, { id: 2, name: 'Luna' }, { id: 3, name: 'Biscuit' }],
      django: `<span class="c"># urls.py</span>
path("api/v1/pets/&lt;int:pet_id&gt;/", APet.as_view()),

<span class="c"># views.py</span>
class APet(UserView):
    <b>def delete(self, request, pet_id):</b>
        pet = request.user.pets.get(id=pet_id)
        message = f"{pet.name} has been deleted"
        pet.delete()
        return Response(message)`,
      contract: 'DELETE pets/&lt;id&gt;/ → 200 "Biscuit has been deleted" · no such pet → 500',
      task: 'both functions, from scratch',
      stub: `// utilities.jsx
// ✏️ DELETE the pet, alert Django's answer,
//    return true only if Django said 200
export const deletePet = async (petId) => {

}

// HomePage.jsx (pets is the page's state)
// ✏️ setPets: every pet except gonePet
const removePetFromList = (gonePet) => {

}`,
      answer: `// utilities.jsx
export const deletePet = async (petId) => {
  let response = await api.delete(\`pets/\${petId}/\`)
  alert(response.data)
  return response.status === 200
}

// HomePage.jsx (pets is the page's state)
const removePetFromList = (gonePet) => {
  setPets(pets.filter((pet) => (
    pet.id !== gonePet.id
  )))
}`,
      hints: ['deletePet is like deleteTask: <code>api.delete(path)</code>, no body. The id goes in the URL with backticks.',
        'Then <code>alert(response.data)</code> and <code>return response.status === 200</code> (true or false).',
        'removePetFromList is HomePage\'s rmTask: <code>setPets(pets.filter((pet) => ( … )))</code>',
        'Keep every pet whose id is different: <code>pet.id !== gonePet.id</code>'],
    },
  }

  // ---------- fake Django (same answers as the real task API) ----------
  const djangoHtml = (title, msg) => `<!DOCTYPE html>… ${title}: ${msg}`
  function fakeDjango(lab, db, method, path, body, hasToken) {
    const R = (status, data) => ({ status, data, note: '' })
    if (!path.startsWith('/api/v1/')) return R(404, djangoHtml('Page not found (404)', path))
    let redirected = false
    if (!path.endsWith('/')) {
      if (method !== 'GET') return R(500, djangoHtml('RuntimeError', `You called this URL via ${method}, but the URL doesn't end in a slash and you have APPEND_SLASH set. Django can't redirect to the slash URL while maintaining ${method} data.`))
      path += '/'; redirected = true
    }
    const parts = path.slice('/api/v1/'.length).split('/').filter(Boolean)
    if (parts[0] !== lab.res || parts.length > 2) return R(404, djangoHtml('Page not found (404)', path))
    if (!hasToken) return R(401, { detail: 'Authentication credentials were not provided.' })
    const notAllowed = () => R(405, { detail: `Method "${method}" not allowed.` })
    const out = (() => {
      if (parts.length === 1) {
        if (method === 'GET') return R(200, clone(db.rows))
        if (method !== 'POST') return notAllowed()
        if (body === undefined) body = {} // axios sends no body: DRF sees an empty request.data
        if (typeof body !== 'object' || body === null || Array.isArray(body)) return R(500, djangoHtml('AttributeError', `'${Array.isArray(body) ? 'list' : body === null ? 'NoneType' : typeof body === 'number' ? 'int' : 'str'}' object has no attribute 'copy'`))
        const v = body[lab.field]
        if (v === undefined) return R(400, { [lab.field]: ['This field is required.'] })
        if (String(v).trim() === '') return R(400, { [lab.field]: ['This field may not be blank.'] })
        const row = { id: ++db.next, [lab.field]: String(v), user: 1 }
        db.rows.push(row); return R(201, clone(row))
      }
      if (!/^\d+$/.test(parts[1])) return R(404, djangoHtml('Page not found (404)', path))
      const id = Number(parts[1]), row = db.rows.find((r) => r.id === id)
      if (!['GET', 'PUT', 'DELETE'].includes(method)) return notAllowed()
      if (!row) return R(500, djangoHtml('DoesNotExist', `${lab.model} matching query does not exist.`))
      if (method === 'GET') return R(200, clone(row))
      if (method === 'PUT') {
        if (typeof body === 'object' && body !== null && body[lab.field] !== undefined) {
          if (String(body[lab.field]).trim() === '') return R(400, { [lab.field]: ['This field may not be blank.'] })
          row[lab.field] = String(body[lab.field])
        }
        return R(200, { ...clone(row), user: 1 })
      }
      const msg = `${row[lab.field]} has been deleted`
      db.rows = db.rows.filter((r) => r !== row)
      return R(200, msg)
    })()
    if (redirected) out.note = '301 → Django added the slash, the browser followed it'
    return out
  }

  // ---------- api (our axios instance) and plain axios ----------
  function makeClients(lab, db, log) {
    const send = (useApi) => (method) => async (url, a, b) => {
      const hasBody = ['POST', 'PUT', 'PATCH'].includes(method)
      const data = hasBody ? a : undefined
      if (typeof url !== 'string') throw new TypeError('The URL must be a string, like "movies/"')
      let path
      if (/^https?:\/\//.test(url)) path = new URL(url).pathname
      else if (useApi) path = '/api/v1/' + url.replace(/^\/+/, '')
      else path = url.startsWith('/') ? url : '/intro-full-stack/lecture-4-crud/' + url
      const headers = useApi ? { ...api.defaults.headers.common } : {}
      const hasToken = !!headers.Authorization
      const res = fakeDjango(lab, db, method, path, clone(data), hasToken)
      log.push({ method, path, data: clone(data), headers, res, useApi })
      const response = { status: res.status, statusText: '', data: res.data, headers: { 'content-type': typeof res.data === 'string' && res.data.startsWith('<!DOCTYPE') ? 'text/html' : 'application/json' }, config: { url, method: method.toLowerCase() } }
      if (!useApi && (res.status < 200 || res.status >= 300)) {
        const err = new Error(`Request failed with status code ${res.status}`); err.name = 'AxiosError'; err.response = response; throw err
      }
      return response
    }
    const make = (useApi) => {
      const s = send(useApi)
      return { get: s('GET'), post: s('POST'), put: s('PUT'), patch: s('PATCH'), delete: s('DELETE') }
    }
    const api = make(true); api.defaults = { baseURL: '/api/v1/', headers: { common: { Authorization: TOKEN } } }
    const axios = make(false); axios.create = () => api
    return { api, axios }
  }

  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  async function runOnce(lab, code, args) {
    const db = { rows: clone(lab.seed), next: lab.seed.length }
    const log = [], alerts = [], sets = []
    const { api, axios } = makeClients(lab, db, log)
    const src = code.replace(/^\s*import\s.*$/gm, '').replace(/\bexport\s+(const|let|function|async)/g, '$1')
    const pick = (n) => (n ? `typeof ${n} === 'function' ? ${n} : undefined` : 'undefined')
    const state = clone(lab.seed)
    const params = ['api', 'axios', 'alert'], vals = [api, axios, (m) => alerts.push(m)]
    if (lab.state) { params.push(lab.state, lab.setter); vals.push(state, (v) => sets.push({ v: clone(v), same: v === state })) }
    let fn
    try { fn = new AsyncFunction(...params, `${src}\n;return { f: ${pick(lab.fn)}, g: ${pick(lab.stateFn)} }`)
    } catch (e) { return { error: `${e.name}: ${e.message}`, log, alerts, db, sets } }
    let fg
    try { fg = await fn(...vals) } catch (e) { return { error: `${e.name}: ${e.message}`, log, alerts, db, sets } }
    if (typeof fg.f !== 'function') return { error: `There's no function called ${lab.fn}. Keep its first line as it was.`, log, alerts, db, sets }
    if (lab.stateFn && typeof fg.g !== 'function') return { error: `There's no function called ${lab.stateFn}. Keep its first line as it was.`, log, alerts, db, sets }
    let ret
    try {
      ret = await Promise.race([fg.f(...clone(args)), new Promise((_, no) => setTimeout(() => no(new Error('Your function never finished (3 s).')), 3000))])
    } catch (e) { return { error: `${e.name || 'Error'}: ${e.message}`, log, alerts, db, sets } }
    if (lab.glue) {
      try { lab.glue(ret, clone(args), fg.g, lab.seed) } catch (e) { return { ret, error: `In ${lab.stateFn}: ${e.name}: ${e.message}`, log, alerts, db, sets, stateErr: true } }
    }
    return { ret, log, alerts, db, sets }
  }

  // ---------- grading ----------
  function grade(key, lab, r, r2, rb, code) {
    const req = r.log[0], C = []
    const add = (ok, text, why) => C.push({ ok, text, why })
    const want = { read: 'GET', create: 'POST', update: 'PUT', delete: 'DELETE' }[key]
    const arg = lab.args[0][0]
    const wantPath = key === 'read' || key === 'create' ? `/api/v1/${lab.res}/` : `/api/v1/${lab.res}/${key === 'update' ? arg.id : arg}/`
    if (r.error && !req) {
      let why = r.error
      if (/Unexpected token|Unexpected end|SyntaxError/.test(r.error) && /=\s*\/\/\s*✏️/.test(code)) why = 'The ✏️ line is still empty: write your axios call after <code>let response =</code>.'
      return [{ ok: false, text: 'Your code runs', why }]
    }
    add(!!req, 'Sends a request', 'No request was sent. Call <code>api.' + want.toLowerCase() + '(…)</code>.')
    if (!req) return C
    add(req.useApi, 'Uses <code>api</code> (base URL + token)', 'You used plain <code>axios</code>: no <code>/api/v1/</code> base URL and no token. Use <code>api</code>.')
    add(req.method === want, `Method is <b>${want}</b>`, `You sent ${req.method}. The Django view only has <code>def ${want.toLowerCase()}</code>.`)
    let pathWhy = `You sent <code>${esc(req.path)}</code>.`
    if (req.path.startsWith('/api/v1/api/v1/')) pathWhy += ' <code>api</code> already adds <code>/api/v1/</code>: start at <code>' + lab.res + '/</code>.'
    else if (req.path.replace(/\/?$/, '/') === wantPath && !req.path.endsWith('/')) pathWhy += ' Add the <b>trailing slash</b>.'
    else if (key === 'update' || key === 'delete') pathWhy += ` The id goes in the URL: <code>${lab.res}/\${…}/</code>, with backticks.`
    add(req.path === wantPath || (key === 'read' && req.path.replace(/\/?$/, '/') === wantPath), `URL is <code>${wantPath.replace('/api/v1/', '')}</code>`, pathWhy)
    if (key === 'create' || key === 'update') {
      const val = arg[lab.field], got = req.data && typeof req.data === 'object' ? req.data[lab.field] : undefined
      add(got === val, `Body has ${lab.field}: "${esc(val)}"`, req.data === undefined ? 'No body. Pass the object as the 2nd argument.' : `The body was <code>${esc(show(req.data))}</code>. Send the object you were given.`)
    }
    const okStatus = { read: 200, create: 201, update: 200, delete: 200 }[key]
    add(req.res.status === okStatus, `Django answers <b>${okStatus}</b>`, `Django answered ${req.res.status}.`)
    if (r.error && !r.stateErr) { add(false, 'Your function finishes', r.error); return C }
    const noAwait = !/await\s+(api|axios)\s*\./.test(code) ? ' Missing <code>await</code>: without it, <code>response</code> is a Promise and <code>response.status</code> is undefined.' : ''
    if (key === 'read') {
      const ok = JSON.stringify(r.ret) === JSON.stringify(lab.seed)
      add(ok, 'Returns the list of movies', r.ret && r.ret.status ? 'You returned the whole response. The list is <code>response.data</code>.' : r.ret instanceof Promise ? 'You returned a Promise: add <code>await</code>.' : `It returned <code>${esc(show(r.ret))}</code>.` + noAwait)
    } else if (key === 'create' || key === 'update') {
      const ok = r.ret && typeof r.ret === 'object' && !r.ret.status && r.ret[lab.field] === arg[lab.field] && typeof r.ret.id === 'number'
      add(ok, `Returns the ${key === 'create' ? 'new' : 'updated'} ${lab.res.slice(0, -1)} (with its id)`, `It returned <code>${esc(show(r.ret))}</code>.` + noAwait)
    } else {
      add(r.ret === true, 'Returns <code>true</code>', `It returned <code>${esc(show(r.ret))}</code>.` + noAwait)
    }
    if (r2 && C.every((c) => c.ok)) {
      const req2 = r2.log[0], a2 = lab.args[1][0]
      const p2 = key === 'create' ? `/api/v1/${lab.res}/` : `/api/v1/${lab.res}/${key === 'update' ? a2.id : a2}/`
      const v2 = key === 'create' || key === 'update' ? req2?.data?.[lab.field] === a2[lab.field] : true
      add(!!req2 && req2.path === p2 && v2, 'Works for any input (not hard-coded)', `Run again with <code>${esc(show(a2))}</code>: it sent ${req2 ? `<code>${esc(req2.method)} ${esc(req2.path)}</code>${req2.data !== undefined ? ' ' + esc(show(req2.data)) : ''}` : 'nothing'}. Use the parameter, not a fixed value.`)
    }
    // Level 2+: Django says no (hidden run with bad input)
    if (rb) {
      const q = rb.log[0], st = q ? q.res.status : '?'
      const okRet = rb.ret === lab.badOk && !rb.error
      const alerted = rb.alerts.length > 0
      let why = `Hidden run with ${lab.badText}: Django answered <b>${st}</b>. `
      if (rb.error) why += `Your function crashed: <code>${esc(rb.error)}</code>. Check <code>response.status</code> before you use the data.`
      else if (!okRet) why += `Your function returned <code>${esc(show(rb.ret)?.slice(0, 80))}</code>; it should return <code>${show(lab.badOk)}</code>.` + (lab.badOk === null ? ' Only return the data when the status is the good one.' : ' Return <code>response.status === 200</code>.')
      else why += 'Show the user why: <code>alert(response.data)</code>.'
      add(okRet && alerted, `When Django says no: alert + <code>${show(lab.badOk)}</code>`, why)
    }
    // Level 3+: the page's state
    if (lab.state && !r.error) {
      const exp = lab.expect(lab.seed, lab.args[0]), exp2 = r2 && lab.expect(lab.seed, lab.args[1])
      const flat = (a) => JSON.stringify((a || []).map((x) => [x && x.id, x && x[lab.field]]))
      const last = r.sets[r.sets.length - 1], last2 = r2 && r2.sets[r2.sets.length - 1]
      let ok = false, why = ''
      if (r.stateErr) why = esc(r.error)
      else if (!last) why = `The page didn't change: call <code>${lab.setter}(…)</code> inside ${lab.stateFn}.`
      else if (last.same) why = `That's the same array React already has, so React won't redraw. Make a <b>new</b> one with <code>.${lab.res === 'pets' ? 'filter' : 'map'}</code>.`
      else if (!Array.isArray(last.v)) why = `${lab.setter} got <code>${esc(show(last.v)?.slice(0, 80))}</code>, not a list.`
      else if (flat(last.v) !== flat(exp)) why = `${lab.setter} got <code>${esc(show(last.v.map((x) => x && x[lab.field])))}</code>. Expected <code>${esc(show(exp.map((x) => x[lab.field])))}</code>.`
      else if (r2 && (!last2 || flat(last2.v) !== flat(exp2))) why = `Hidden run with <code>${esc(show(lab.args[1][0]))}</code>: ${lab.setter} got <code>${esc(show(last2 ? last2.v.map((x) => x && x[lab.field]) : 'nothing'))}</code>. Match by id, not a fixed one.`
      else ok = true
      add(ok, `The page updates (<code>${lab.setter}</code>)`, why)
    }
    return C
  }

  // ---------- UI ----------
  document.querySelectorAll('.crudlab').forEach((root) => {
    const key = root.dataset.lab, lab = LABS[key]
    const store = 'crudlab2:' + key
    let saved = null
    try { saved = localStorage.getItem(store) } catch {}
    root.innerHTML = `
      <div class="cl-left">
        <div class="cl-app"><div class="cl-apphead">${lab.icon} <b>${lab.app}</b><span>fake app</span></div><p>${lab.blurb}</p><ul class="cl-list"></ul></div>
        <p class="cl-lbl">Django already has <span>${lab.contract}</span></p>
        <pre class="cl-dj">${lab.django}</pre>
      </div>
      <div class="cl-right">
        <p class="cl-lbl">${lab.state ? 'your code' : 'client/src/utilities.jsx'} <span>${lab.task}</span></p>
        <textarea class="cl-code" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>
        <div class="cl-btns"><button class="cl-run">▶ Run</button><button class="cl-hint">Hint 1/${lab.hints.length}</button><button class="cl-reset">Reset</button><button class="cl-ans" title="instructor: fill in the answer">Answer</button></div>
        <div class="cl-out"><span class="cl-muted">Press Run: the request goes to a fake Django that answers exactly like ours.</span></div>
        <div class="cl-result"></div>
      </div>`
    const $ = (s) => root.querySelector(s)
    const ta = $('.cl-code'), out = $('.cl-out'), result = $('.cl-result'), list = $('.cl-list')
    ta.value = saved || lab.stub
    const save = () => { try { localStorage.setItem(store, ta.value) } catch {} }
    const drawList = (rows, mark, gone) => {
      const f = lab.field
      list.innerHTML = rows.map((r) => `<li class="${r.id === mark ? 'new' : ''}">${esc(r[f])}${r.year ? ` <span>(${r.year})</span>` : ''}</li>`).join('') +
        (gone ? `<li class="gone">${esc(gone)}</li>` : '')
    }
    const initial = () => key === 'read' ? (list.innerHTML = '<li class="cl-empty">Nothing yet: getMovies isn\'t written</li>') : drawList(lab.seed)
    initial()
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end') }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run() }
    })
    ta.addEventListener('input', save)
    let hintN = 0
    const hintBtn = $('.cl-hint')
    hintBtn.onclick = () => {
      const n = Math.min(hintN, lab.hints.length - 1)
      out.innerHTML = lab.hints.slice(0, n + 1).map((h, i) => `<div class="cl-hinttxt">💡 ${i + 1}. ${h}</div>`).join('')
      hintN = n + 1
      hintBtn.textContent = hintN < lab.hints.length ? `Hint ${hintN + 1}/${lab.hints.length}` : 'Hints'
    }
    $('.cl-reset').onclick = () => { ta.value = lab.stub; save(); out.innerHTML = '<span class="cl-muted">Reset. The fake database is back to the start.</span>'; result.innerHTML = ''; result.className = 'cl-result'; initial() }
    $('.cl-ans').onclick = () => { ta.value = lab.answer; save() }
    async function run() {
      const r = await runOnce(lab, ta.value, lab.args[0])
      const r2 = lab.args[1] ? await runOnce(lab, ta.value, lab.args[1]) : null
      const rb = lab.bad ? await runOnce(lab, ta.value, lab.bad) : null
      let html = ''
      for (const q of r.log) {
        html += `<div class="cl-req">→ <b>${q.method}</b> ${esc(q.path)}${q.data !== undefined ? ` <span class="cl-body">${esc(show(q.data))}</span>` : ''}${q.headers.Authorization ? ' <span class="cl-tok">🔑 token</span>' : ' <span class="cl-notok">no token</span>'}</div>`
        const d = typeof q.res.data === 'string' && q.res.data.startsWith('<!DOCTYPE') ? q.res.data : show(q.res.data)
        html += `<div class="cl-res s${String(q.res.status)[0]}">← <b>${q.res.status}</b> ${esc(d.length > 190 ? d.slice(0, 190) + '…' : d)}${q.res.note ? ` <span class="cl-muted">(${q.res.note})</span>` : ''}</div>`
      }
      for (const a of r.alerts) html += `<div class="cl-alert">alert: ${esc(show(a))}</div>`
      for (const st of r.sets || []) html += `<div class="cl-set">${lab.setter}(${esc(show(Array.isArray(st.v) ? st.v.map((x) => x && x[lab.field]) : st.v)?.slice(0, 120))})</div>`
      if (r.error && !r.stateErr) html += `<div class="cl-err">${esc(r.error)}</div>`
      else html += `<div class="cl-ret">${lab.fn}(${esc(lab.args[0].map(show).join(', '))}) returned <code>${esc(show(r.ret instanceof Promise ? 'a Promise' : r.ret)?.slice(0, 140))}</code></div>`
      out.innerHTML = html || '<span class="cl-muted">No request was sent.</span>'
      // the fake page reacts the way our React code would
      if (!r.error || r.stateErr) {
        const lastSet = r.sets && r.sets[r.sets.length - 1], shown = lastSet && Array.isArray(lastSet.v) ? lastSet.v : lab.seed
        if (key === 'read') Array.isArray(r.ret) && r.ret.length ? drawList(r.ret) : (list.innerHTML = `<li class="cl-empty">The page got ${esc(show(r.ret)?.slice(0, 40))}: nothing to show</li>`)
        if (key === 'create') drawList(r.ret && r.ret.id ? [...lab.seed, r.ret] : lab.seed, r.ret && r.ret.id)
        if (key === 'update') drawList(shown.filter((x) => x && typeof x === 'object'), lastSet && r.ret && r.ret.id)
        if (key === 'delete') { const rows = shown.filter((x) => x && typeof x === 'object'), gone = lab.seed.filter((p) => !rows.some((x) => x.id === p.id)); drawList(rows, null, gone.map((g) => g[lab.field]).join(', ') || null) }
      }
      const checks = grade(key, lab, r, r2, rb, ta.value)
      const allOk = checks.length && checks.every((c) => c.ok)
      const first = checks.find((c) => !c.ok)
      result.className = 'cl-result ' + (allOk ? 'ok' : 'no')
      result.innerHTML = `<div class="cl-checks">${checks.map((c) => `<span class="${c.ok ? 'y' : 'n'}">${c.ok ? '✔' : '✘'} ${c.text}</span>`).join('')}</div>` +
        (allOk ? `<div class="cl-big">✔ It works!${lab.bad ? ' Yes and no answers both handled.' : ' Django said yes and the page updated.'}</div>` : `<div class="cl-why">Not yet: ${first.why}</div>`)
    }
    $('.cl-run').onclick = run
  })
})()
