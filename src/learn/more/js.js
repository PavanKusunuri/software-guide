/* JavaScript track, deep-dive lessons. `after` = id of the lesson this one follows. */
const P = (id, label, kind) => ({ id, label, kind });

export const JS_MORE = [
  {
    id: 'axios-fetch', after: 'async-await', cat: 'async', icon: '📡', title: 'Axios vs Fetch & Interceptors',
    tagline: 'The same HTTP request, with different defaults. The defaults are what the interviewer asks about.',
    covers: ['Axios vs Fetch', 'Interceptors', 'Timeouts & Cancelling', 'HTTP Error Handling'],
    definition: '**Fetch** is the HTTP client built into browsers and into Node.js 18 and later. **Axios** is a library on top of the platform\'s HTTP features that adds conveniences: automatic JSON, errors for 4xx and 5xx, timeouts and **interceptors**, which are functions that run on every request or response.',
    realWorld: { title: 'the payment that "succeeded"', text: 'A page showed "Payment complete" while the server had answered 500. The code was `try { await fetch(url); showSuccess(); } catch { showError(); }`. Fetch rejects only when no response arrives at all. A 500 is a response, so the `catch` never ran. One line, `if (!res.ok) throw …`, was missing.' },
    problem: 'You replace Axios with fetch to save a dependency. The code still works, until a request fails. Then wrong messages appear, requests hang for minutes and expired logins are no longer refreshed. What did Axios do quietly for you?',
    sim: { sims: [
      { label: 'A 500 answer',
        code: "// fetch\nconst res = await fetch('/api/pay');\nif (!res.ok) throw new Error(`HTTP ${res.status}`);\nconst data = await res.json();\n\n// axios\nconst { data } = await axios.get('/api/pay');",
        panels: [P('net', 'Server', 'list'), P('f', 'fetch', 'list'), P('a', 'axios', 'list')],
        steps: [
          { l: 2, say: 'The server crashes and answers with **500**.', set: { net: ['500 Internal Server Error'], f: [], a: [] } },
          { l: 2, say: 'For fetch this is a delivered response. The promise **resolves**, with `res.ok` set to `false`.', set: { f: ['!resolved, ok: false'] } },
          { l: 3, say: 'So you have to check `res.ok` yourself, every time.', set: { f: ['resolved, ok: false', '!throw new Error("HTTP 500")'] } },
          { l: 7, say: 'Axios **rejects** for every status outside 200 to 299. The details are in `error.response`.', set: { a: ['!rejected: error.response.status = 500'] } },
          { l: [4, 7], say: 'On success, fetch needs a second `await` for the JSON. Axios has already parsed it into `data`.', set: { net: ['200 OK'], f: ['res → await res.json()'], a: ['res.data'] } },
        ] },
      { label: 'Interceptor: token refresh',
        code: "api.interceptors.request.use((config) => {\n  config.headers.Authorization = `Bearer ${accessToken}`;\n  return config;\n});\napi.interceptors.response.use((res) => res, async (error) => {\n  const { config, response } = error;\n  if (response?.status !== 401 || config._retried) throw error;\n  config._retried = true;\n  refreshing ??= refresh().finally(() => { refreshing = null; });\n  accessToken = await refreshing;\n  return api(config);\n});",
        panels: [P('q', 'Requests', 'queue'), P('log', 'Network', 'log')],
        steps: [
          { l: [1, 2, 3], say: 'The **request interceptor** adds the token to every call. No component has to think about it.', set: { q: ['GET /orders', 'GET /profile'], log: [] } },
          { l: 7, say: 'The token has expired, and both calls get a 401. The **response interceptor** sees them before your code does.', set: { log: ['!401 /orders', '!401 /profile'] } },
          { l: 9, say: 'The first one starts a refresh. The second finds `refreshing` already set and waits for the **same promise**. One refresh, not two.', set: { q: ['~GET /orders (waiting)', '~GET /profile (waiting)'], log: ['401 /orders', '401 /profile', '!POST /refresh'] } },
          { l: 11, say: 'With the new token, both original requests are sent again.', set: { q: ['!GET /orders', '!GET /profile'], log: ['401 /orders', '401 /profile', 'POST /refresh', '!200 /orders', '!200 /profile'] } },
          { l: [7, 8], say: '`_retried` prevents an endless loop if the new token is refused as well. The user noticed nothing.', set: { q: [] } },
        ] },
    ] },
    idea: [
      '**Errors.** Fetch rejects only when no response arrives: no network, blocked by CORS, or aborted. Axios also rejects for 4xx and 5xx.',
      '**JSON.** With fetch you write `JSON.stringify(body)`, set the `Content-Type` header, and call `res.json()`. Axios does all three when you pass an object.',
      '**Timeouts.** Neither has one by default. Axios takes `timeout: 5000`. With fetch you pass `signal: AbortSignal.timeout(5000)`. Both accept an `AbortController` signal for cancelling.',
      '**Interceptors.** Built into Axios. With fetch you write a small wrapper function and use it everywhere, which is often enough.',
      '**In favour of fetch:** nothing to download, streaming of the response body, and frameworks build on it (Next.js extends it with caching). **In favour of Axios:** consistent behaviour, interceptors and upload progress.',
    ],
    remember: ['fetch: check `res.ok`.', 'axios: non-2xx goes to `catch`.', 'Set a timeout yourself, in both.', 'Interceptor = middleware for HTTP calls.'],
    pitfalls: ['Treating a resolved fetch as success.', 'Setting `Content-Type` by hand for `FormData`: the boundary is missing, and the upload fails.', 'Forgetting to `return config` or to rethrow the error in an interceptor.', 'Refreshing the token once per failed request instead of sharing one promise.'],
    code: { title: 'A small fetch wrapper with the useful Axios defaults', lang: 'js', src: `export class HttpError extends Error {
  constructor(status, body) { super('HTTP ' + status); this.name = 'HttpError'; this.status = status; this.body = body; }
}

export async function http(path, { method = 'GET', body, headers, timeout = 8000, signal } = {}) {
  const isForm = body instanceof FormData;
  const limit = AbortSignal.timeout(timeout);
  const res = await fetch('/api' + path, {
    method,
    credentials: 'include',                                         // send cookies
    signal: signal ? AbortSignal.any([signal, limit]) : limit,      // caller cancels, or time is up
    headers: { ...(body && !isForm && { 'Content-Type': 'application/json' }), ...headers },
    body: body && !isForm ? JSON.stringify(body) : body,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = res.status === 204 ? null : isJson ? await res.json() : await res.text();
  if (!res.ok) throw new HttpError(res.status, data);               // the line everybody forgets
  return data;
}

// const order = await http('/orders', { method: 'POST', body: { sku: 'A1' } });

// The Axios version of the basics
export const api = axios.create({ baseURL: '/api', timeout: 8000, withCredentials: true });` },
    interview: [
      { q: 'What is the difference between Axios and Fetch?', a: 'Fetch is built in, resolves even for 404 and 500, needs `res.json()` and has no interceptors. Axios is a dependency that rejects for non-2xx, parses and sends JSON automatically, and has a `timeout` option, interceptors and upload progress.' },
      { q: 'What are interceptors and what do you use them for?', a: 'Functions that run before every request is sent or after every response arrives. Typical uses: adding the auth token, refreshing an expired token on a 401, logging, a request id, and turning errors into one common format.' },
      { q: 'How do you handle a session that expires while the user is working?', a: 'Use a short access token and a longer refresh token in an HttpOnly cookie. On a 401, the interceptor refreshes once, repeats the request and the user continues. If the refresh fails too, save the draft and send the user to the login page.' },
      { q: 'How do you call several APIs in one function?', a: 'If they are independent, start them together with `Promise.all`. If one needs the result of another, `await` them in order. If a partial result is useful, use `Promise.allSettled`.' },
    ],
    quiz: { q: 'The server answers 404. What happens with `await fetch(url)`?', options: ['It throws, and the catch block runs', 'It resolves, with res.ok set to false', 'It returns null', 'It retries once and then throws'], answer: 1, why: 'Fetch rejects only if no response arrives. A 404 is a complete response, so check `res.ok` or `res.status`.', notes: ['That is the behaviour of Axios.', '', 'You always get a `Response` object.', 'Fetch never retries by itself.'] },
  },

  {
    id: 'bundlers-webpack', after: 'modules', cat: 'runtime', icon: '📦', title: 'Bundlers, Transpilers & webpack from Scratch',
    tagline: 'From fifty source files to three small ones that every browser understands.',
    covers: ['Bundler', 'webpack Configuration', 'Transpiler vs Compiler', 'Tree Shaking', 'Polyfills'],
    definition: 'A **bundler** (webpack, Rollup, Vite) follows your `import` statements and joins the modules into a few optimised files. A **transpiler** (Babel, SWC, TypeScript) rewrites source code into another version of a similar language, such as JSX into plain JavaScript. A **compiler** is the general term for translating code from one language into another, often a lower-level one.',
    realWorld: { title: 'one import, 70 KB', text: 'A dashboard felt slow on phones. The bundle report showed the whole of lodash in the main file, caused by `import _ from "lodash"` for a single `debounce`. The CommonJS version cannot be tree-shaken. Importing `lodash/debounce` removed almost all of it, and a chart library that only the reports page used moved into its own file with `import()`.' },
    problem: '"Configure webpack for a React project from scratch" sounds like memorising a file. It becomes easy once you know the five questions that the file answers. What are they?',
    sim: { sims: [
      { label: 'The five parts',
        code: "module.exports = {\n  entry: './src/index.jsx',\n  output: { path: DIST, filename: '[name].[contenthash].js' },\n  module: { rules: [\n    { test: /\\.jsx?$/, exclude: /node_modules/, use: 'babel-loader' },\n    { test: /\\.css$/, use: ['style-loader', 'css-loader'] },\n  ] },\n  plugins: [new HtmlWebpackPlugin({ template: './public/index.html' })],\n  mode: 'production',\n};",
        panels: [P('graph', 'Module graph', 'list'), P('out', 'dist/', 'list')],
        steps: [
          { l: 2, say: '**Entry: where do I start?** webpack opens this file and follows each import.', set: { graph: ['!index.jsx'], out: [] } },
          { l: 2, say: 'It builds a **graph** of everything that can be reached, including packages from `node_modules`.', set: { graph: ['index.jsx', '!App.jsx', '!app.css', '!react', '!logo.svg'] } },
          { l: 5, say: '**Loaders: how do I read this file type?** webpack itself only knows JavaScript and JSON. Babel turns JSX into function calls.', set: { graph: ['index.jsx → js', 'App.jsx → js', 'app.css', 'react', 'logo.svg'] } },
          { l: 6, say: 'Several loaders run from **right to left**: `css-loader` reads the CSS, then `style-loader` puts it into the page.', set: { graph: ['index.jsx → js', 'App.jsx → js', '!app.css → js', 'react', 'logo.svg'] } },
          { l: 8, say: '**Plugins: what else should happen?** They work on the whole build. This one writes an `index.html` with the correct script tags.', set: { out: ['!index.html'] } },
          { l: 9, say: '**Mode: for whom?** `production` minifies and removes unused exports. `development` keeps names readable and builds fast.', set: { out: ['index.html', '~unused exports removed'] } },
          { l: 3, say: '**Output: where does it go?** The hash changes only when the content changes, so browsers may cache the file for a year.', set: { out: ['index.html', '!main.59613cee.js'] } },
        ] },
      { label: 'Tree shaking',
        code: "// math.js\nexport const add = (a, b) => a + b;\nexport const mul = (a, b) => a * b;\n\n// index.js\nimport { add } from './math.js';\nconsole.log(add(2, 3));",
        panels: [P('src', 'Exports', 'list'), P('out', 'Bundle', 'list')],
        steps: [
          { l: [2, 3], say: 'Two exports.', set: { src: ['add', 'mul'], out: [] } },
          { l: 6, say: 'ES module imports are **static**: they cannot depend on a condition. So the bundler knows, without running anything, that only `add` is used.', set: { src: ['!add (used)', '~mul (never imported)'] } },
          { l: 7, say: 'The production build leaves `mul` out. That is tree shaking: dead branches fall off.', set: { out: ['!console.log(5)'] } },
          { say: 'With CommonJS, `require(name)` can be calculated at run time. The bundler has to keep almost everything, to be safe.', set: { src: ['require(anything)'], out: ['add', 'mul'] } },
        ] },
    ] },
    idea: [
      'The five questions: **entry** (where do I start?), **output** (where does it go?), **loaders** (how do I read this file type?), **plugins** (what else should happen?), **mode** (development or production?).',
      '**Loader vs plugin**, a favourite question: a loader transforms **one file** at a time while it is being imported. A plugin can act at **any point of the build** and on the whole result: write HTML, extract CSS, analyse the size.',
      '**Transpiling is not polyfilling.** Babel can rewrite the *syntax* `a?.b`. It cannot invent a missing *function* such as `Array.prototype.at`. For this you load a **polyfill**: code that adds the function if the browser does not have it. The `browserslist` setting decides which browsers count.',
      '**Code splitting**: `import("./Chart.jsx")` creates a separate file that is loaded on demand. `splitChunks` moves shared packages into their own file, which stays cached while your own code changes.',
      '**What about Vite?** In development it serves your files as native ES modules and transforms only what the browser asks for, so it starts almost at once. For production it creates a bundle. New projects usually choose Vite or a framework. webpack is still found in a great many existing projects.',
    ],
    remember: ['Entry, output, loaders, plugins, mode.', 'Loaders run right to left.', 'Tree shaking needs ES modules.', 'Babel = syntax, polyfill = missing functions.'],
    pitfalls: ['No `exclude: /node_modules/`: the build becomes many times slower.', 'File names without a hash: users keep the old version after a release.', 'Publishing source maps by accident. Upload them to the error tracker instead.', 'Putting secrets into build-time variables. They end up readable in the bundle.'],
    code: { title: 'A complete webpack 5 config for React', lang: 'js', src: `// npm i react react-dom
// npm i -D webpack webpack-cli webpack-dev-server html-webpack-plugin mini-css-extract-plugin
//          css-loader babel-loader @babel/core @babel/preset-env @babel/preset-react
const path = require('node:path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = (env, argv) => {
  const prod = argv.mode === 'production';
  return {
    entry: './src/index.jsx',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: prod ? '[name].[contenthash].js' : '[name].js',
      publicPath: '/',
      clean: true,                                              // empty dist/ first
    },
    resolve: { extensions: ['.js', '.jsx'] },                   // import './App' finds App.jsx
    module: {
      rules: [
        { test: /\\.jsx?$/, exclude: /node_modules/, use: {
          loader: 'babel-loader',
          options: { presets: ['@babel/preset-env', ['@babel/preset-react', { runtime: 'automatic' }]] },
        } },
        { test: /\\.css$/, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
        { test: /\\.(png|jpe?g|svg|webp)$/, type: 'asset' },     // small: inline, large: own file
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({ template: './public/index.html' }),
      new MiniCssExtractPlugin({ filename: prod ? '[name].[contenthash].css' : '[name].css' }),
    ],
    optimization: { splitChunks: { chunks: 'all' }, runtimeChunk: 'single' },
    devtool: prod ? 'source-map' : 'eval-source-map',
    devServer: { port: 3000, hot: true, historyApiFallback: true },   // fallback for React Router
  };
};

// package.json
// "scripts": { "dev": "webpack serve --mode development", "build": "webpack --mode production" }` },
    interview: [
      { q: 'What is a bundler, and why do we need one?', a: 'It follows the imports from an entry file, joins the modules into a few files and optimises them: minifying, tree shaking, splitting and hashing file names. Without it, the browser would request hundreds of small files and could not read JSX or TypeScript.' },
      { q: 'What is the difference between a loader and a plugin in webpack?', a: 'A loader transforms a single file while it is imported, for example JSX to JavaScript. A plugin hooks into the whole build process, for example to generate the HTML file, extract CSS or analyse the bundle.' },
      { q: 'Transpiler vs compiler vs polyfill?', a: 'A compiler translates code into another language, often a lower-level one. A transpiler is a compiler between similar levels, such as TypeScript to JavaScript. A polyfill translates nothing: it is code that adds a missing function at run time.' },
      { q: 'What is tree shaking, and when does it not work?', a: 'Removing exports that nobody imports from the production bundle. It needs ES modules, because their imports are static. It fails with CommonJS packages and with files that have side effects when imported.' },
    ],
    quiz: { q: 'You use `structuredClone` and must support a browser that does not have it. What do you need?', options: ['Babel with preset-env', 'A polyfill', 'Tree shaking', 'A CSS loader'], answer: 1, why: '`structuredClone` is a function, not syntax. A transpiler rewrites syntax. A polyfill supplies the missing function.', notes: ['On its own it rewrites syntax. Missing functions need code such as core-js.', '', 'That removes code. Here something has to be added.', 'It only handles style files.'] },
  },
];
