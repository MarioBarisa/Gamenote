import { defineConfig, loadEnv } from "vite";
import { createRequire } from "node:module";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";

// Dev-only PSN auth+relay middleware.
function psnDevServer() {
  const require = createRequire(import.meta.url);
  const { psnExchange } = require("./netlify/functions/lib/_psnExchange.js");
  const { psnRelay } = require("./netlify/functions/lib/_psnRelay.js");

  const respond = (res, statusCode, body) => {
    res.statusCode = statusCode;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    res.end(JSON.stringify(body));
  };

  return {
    name: "psn-dev-server",
    configureServer(server) {
      server.middlewares.use("/.netlify/functions/psn-auth", async (req, res) => {
        if (req.method !== "POST") return respond(res, 405, { error: "Method not allowed" });

        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 8192) return respond(res, 413, { error: "Zahtjev prevelik." });
        }

        let payload;
        try {
          payload = body ? JSON.parse(body) : {};
        } catch {
          return respond(res, 400, { error: "Neispravan zahtjev." });
        }
        if (!payload || typeof payload !== "object") return respond(res, 400, { error: "Neispravan zahtjev." });

        const result = await psnExchange(payload);
        return respond(res, result.ok ? 200 : result.status, result.ok ? result.tokens : { error: result.error });
      });

      // req.url bez mount prefiksa
      server.middlewares.use("/.netlify/functions/psn-relay", async (req, res) => {
        const m = req.method;
        if (m !== "GET" && m !== "POST") return respond(res, 405, { error: "Method not allowed" });

        let body = null;
        if (m === "POST") {
          let raw = "";
          for await (const chunk of req) {
            raw += chunk;
            if (raw.length > 65536) return respond(res, 413, { error: "Zahtjev prevelik." });
          }
          body = raw;
        }

        const result = await psnRelay(req.url || "/", req.headers["authorization"], { method: m, body });
        if (!result.ok) return respond(res, result.status, { error: result.error });
        res.statusCode = result.status;
        res.setHeader("content-type", result.contentType);
        res.setHeader("cache-control", "no-store");
        res.end(result.body);
      });
    },
  };
}

function steamDevServer(env) {
  const require = createRequire(import.meta.url);
  const { steamRelay } = require('./netlify/functions/lib/_steamRelay.js');
  return {
    name: 'steam-dev-server',
    configureServer(server) {
      server.middlewares.use('/.netlify/functions/steam', async (req, res) => {
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        function respond(status, data) {
          res.statusCode = status;
          res.end(JSON.stringify(data));
        }
        if (req.method !== 'POST') return respond(405, { error: 'Metoda nije dopuštena.' });
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body) > 4096) return respond(413, { error: 'Zahtjev je prevelik.' });
        }
        let payload;
        try {
          payload = JSON.parse(body || '{}');
        } catch {
          return respond(400, { error: 'Neispravan zahtjev.' });
        }
        const result = await steamRelay(payload, req.headers.authorization, { env });
        return respond(result.ok ? 200 : result.status, result.ok ? result.data : { error: result.error });
      });
    },
  };
}

function webAuthDevServer(env) {
  const require = createRequire(import.meta.url);
  // Osvježi handler pri ponovnom pokretanju Vitea.
  const authPath = require.resolve('./netlify/functions/web-auth.js');
  delete require.cache[authPath];
  const { createHandler, MAX_BODY_BYTES } = require(authPath);
  const handler = createHandler(env, fetch, { localDev: true });
  return {
    name: 'web-auth-dev-server',
    configureServer(server) {
      server.middlewares.use('/.netlify/functions/web-auth', async (req, res, next) => {
        try {
          const chunks = [];
          let bytes = 0;
          if (req.method === 'POST') {
            for await (const chunk of req.iterator({ destroyOnReturn: false })) {
              bytes += chunk.length;
              if (bytes > MAX_BODY_BYTES) {
                res.writeHead(413, { 'content-type': 'application/json', 'cache-control': 'no-store' });
                req.resume();
                return res.end(JSON.stringify({ error: 'invalid_request' }));
              }
              chunks.push(chunk);
            }
          }
          const result = await handler({
            httpMethod: req.method, headers: req.headers, body: Buffer.concat(chunks).toString('utf8'),
          });
          res.writeHead(result.statusCode, result.headers);
          res.end(result.body);
        } catch (error) {
          if (res.destroyed || (req.destroyed && !req.complete)) return;
          next(error);
        }
      });
    },
  };
}

function accountDevServer(name, env) {
  const require = createRequire(import.meta.url);
  const handler = require(`./netlify/functions/${name}.js`).createHandler(env);
  const limit = name === 'admin' ? 2048 : 1024;
  return {
    name: `${name}-dev-server`,
    configureServer(server) {
      server.middlewares.use(`/.netlify/functions/${name}`, async (req, res) => {
        let body = '';
        if (req.method === 'POST') {
          for await (const chunk of req) {
            body += chunk;
            if (body.length > limit) {
              res.writeHead(413, { 'content-type': 'application/json', 'cache-control': 'no-store' });
              return res.end(JSON.stringify({ error: 'request' }));
            }
          }
        }
        const result = await handler({ httpMethod: req.method, headers: req.headers, body });
        res.writeHead(result.statusCode, result.headers);
        res.end(result.body);
      });
    },
  };
}

function appApiDevServer(env) {
  const require = createRequire(import.meta.url);
  const apiPath = require.resolve('./netlify/functions/lib/_appApi.js');
  const loadApi = () => {
    delete require.cache[apiPath];
    return require(apiPath).appApi;
  };
  let appApi = loadApi();
  return {
    name: 'app-api-dev-server',
    configureServer(server) {
      server.watcher.add(apiPath);
      server.watcher.on('change', file => {
        if (file === apiPath) appApi = loadApi();
      });
      server.middlewares.use('/.netlify/functions/app-api', async (req, res) => {
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        const respond = (status, data) => { res.statusCode = status; res.end(JSON.stringify(data)); };
        if (req.method !== 'POST') return respond(405, { error: 'Metoda nije dopuštena.' });
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body) > 4300000) return respond(413, { error: 'Zahtjev je prevelik.' });
        }
        let payload;
        try { payload = JSON.parse(body || '{}'); }
        catch { return respond(400, { error: 'Neispravan zahtjev.' }); }
        const result = await appApi(payload, req.headers.authorization, { env, ip: req.socket.remoteAddress });
        if (result.retryAfter) res.setHeader('Retry-After', String(result.retryAfter));
        respond(result.status, result.data);
      });
    },
  };
}

function libraryCardDevServer(env) {
  const require = createRequire(import.meta.url);
  const { libraryCard } = require('./netlify/functions/lib/_libraryCard.js');
  return {
    name: 'library-card-dev-server',
    configureServer(server) {
      server.middlewares.use('/.netlify/functions/library-card', async (req, res) => {
        const { searchParams } = new URL(req.url, 'http://localhost');
        const result = await libraryCard(req.method, searchParams.get('username'), {
          env, ip: req.socket.remoteAddress,
          group: searchParams.get('group'),
          compare: searchParams.get('compare'),
          metadata: searchParams.get('format') === 'metadata',
          renderGroup: async (...args) => {
            const renderer = await server.ssrLoadModule('/scripts/render-library-card.js');
            return renderer.renderGroupCard(...args);
          },
          render: async (header, avatar) => {
            const renderer = await server.ssrLoadModule('/scripts/render-library-card.js');
            return renderer.renderLibraryCard(header, avatar);
          },
          renderComparison: async (left, right) => {
            const renderer = await server.ssrLoadModule('/scripts/render-library-card.js');
            return renderer.renderComparisonCard(left, right);
          },
        });
        res.writeHead(result.status, result.headers);
        res.end(result.binary ? Buffer.from(result.body, 'base64') : result.body);
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'supabase', test: /node_modules\/@supabase\// }],
        },
      },
    },
  },
  plugins: [
    tailwindcss(),
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === 'hover-tilt',
        },
      },
    }),
    psnDevServer(),
    libraryCardDevServer({ ...loadEnv(mode, process.cwd(), ''), ...process.env }),
    appApiDevServer({ ...loadEnv(mode, process.cwd(), ''), ...process.env }),
    webAuthDevServer({ ...loadEnv(mode, process.cwd(), ''), ...process.env }),
    accountDevServer('mfa-recovery', { ...loadEnv(mode, process.cwd(), ''), ...process.env }),
    accountDevServer('admin', { ...loadEnv(mode, process.cwd(), ''), ...process.env }),
    steamDevServer({ ...loadEnv(mode, process.cwd(), ''), ...process.env }),
  ],
  // Izbjegni zastarjeli cache TCG modula.
  optimizeDeps: {
    exclude: ['hover-tilt/web-component'],
  },
  server: {
    proxy: {
      '/api/rawg': {
        target: 'https://api.rawg.io/api',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/rawg/, ''),
         secure: false,
      },
    }
  }
}));
