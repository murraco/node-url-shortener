# Node URL Shortener

Base58 URL shortener built with Node.js, Express and Sequelize

[![CI](https://github.com/murraco/node-url-shortener/actions/workflows/ci.yml/badge.svg)](https://github.com/murraco/node-url-shortener/actions/workflows/ci.yml)

A small web app and JSON API that turns a long URL into a short one that redirects to the original. Each URL is stored once in MySQL under an auto-increment id, and the short code is that id written in Base58. The Base58 idea and the page follow the coligo.io [URL shortener tutorial](https://web.archive.org/web/20160411185424/http://coligo.io/create-url-shortener-with-node-express-mongo/) (archived copy), which uses MongoDB instead.

![Screenshot of the URL shortener page](screenshot.png)

## Features

- Short links for any `http` or `https` URL, up to 255 characters.
- The same URL always gets the same short link, and URLs that differ only in case get different ones.
- Short codes use Base58, which leaves out look-alike characters such as `0`, `O`, `I` and `l`.
- A one-page web interface that shows the error when shortening fails, and a JSON API.
- Public base URL, reverse proxy support and database settings come from environment variables.
- Schema migrations with Sequelize CLI.

## Stack

Node.js 24+, Express 5, Sequelize 6, MySQL 8, Bootstrap 3 and jQuery, Mocha and Supertest. Exact versions are in [`package.json`](package.json).

## Architecture

The short code is the row id encoded in Base58, so no code is stored. A unique index on `longUrl` keeps one row per URL, and its collation is case-sensitive (`utf8mb4_bin`) because URL paths are. An existing database needs `npm run migrate` for case-sensitive URLs, and undoing that migration fails while two stored URLs differ only in case. Concurrent requests go through `findOrCreate`, with a lookup as the fallback when the index rejects the second insert.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as App
  participant D as MySQL

  B->>A: POST /api/shorten with a long URL
  A->>D: find or create the row for that URL
  D-->>A: row with its numeric id
  A-->>B: short URL with the id encoded in Base58

  B->>A: GET /dPas
  Note over A: decode dPas to the id
  A->>D: look up the id
  D-->>A: stored URL
  A-->>B: 302 redirect to the stored URL
```

| Method | Path | Auth | Body | Answers |
|---|---|---|---|---|
| `GET` | `/` | none | none | `200` and the web page |
| `GET` | `/api-status` | none | none | `200` |
| `POST` | `/api/shorten` | none | `url` | `201` and the short URL; `400` |
| `GET` | `/:encodedId` | none | none | `302` to the stored URL; `404` |

`POST /api/shorten` returns `{ "shortUrl": "<base>/<code>" }` and answers `400` for a missing URL, one that is not `http` or `https`, or one over 255 characters. `GET /:encodedId` answers `404` for a code that is not valid Base58, and redirects to the site root when the code is valid but not stored. Errors are JSON with an `error` field: `404` for a path or method that no route handles, another `4xx` status for a request Express cannot parse, such as malformed JSON or a malformed percent escape in the path, and `500` with a generic message for anything unexpected. Register new single-segment routes before `/:encodedId` in `config/routes/url.js`, or they are read as short codes.

## File structure

```text
node-url-shortener/
├── api/
│   ├── controllers/      # UrlController: shorten and redirect
│   ├── helpers/          # Base58 encode and decode
│   └── models/           # Url model
├── config/
│   ├── env/              # development, test and production settings
│   ├── middleware/       # JSON error handler
│   ├── routes/           # route definitions
│   ├── database.js       # Sequelize CLI configuration
│   ├── express.js        # app setup
│   ├── load-env.js       # reads .env
│   └── sequelize.js      # database connection
├── migrations/           # Urls table and its case-sensitive column
├── seeders/              # empty, for Sequelize CLI
├── test/                 # Mocha tests, run against MySQL
├── view/                 # index.html, css/styles.css, javascript/shorten.js
├── .github/              # CI workflow and Dependabot
├── .env.example          # template for local configuration
├── .sequelizerc          # Sequelize CLI paths
├── eslint.config.js
├── index.js              # entry point
├── package.json
└── screenshot.png
```

## Quick start

Requirements: Node.js 24 or later and a MySQL 8 server. Docker is the quickest way to get one.

```bash
git clone https://github.com/murraco/node-url-shortener.git
cd node-url-shortener
npm ci
cp .env.example .env
```

Start MySQL and wait until it accepts connections:

```bash
docker run -d --name node-url-shortener-mysql -p 127.0.0.1:3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=shortener_dev mysql:8
until docker exec node-url-shortener-mysql mysqladmin ping -h 127.0.0.1 -uroot -proot --silent; do sleep 2; done
```

Run the server with `npm start`, or with `npm run dev` to restart on changes. In development it creates the `Urls` table on startup. Open `http://localhost:3000`, or use the API:

```bash
curl -X POST http://localhost:3000/api/shorten \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/a/long/path"}'
curl -i http://localhost:3000/2
```

The first call returns `{"shortUrl":"http://localhost:3000/2"}` and the second redirects to the original URL.

## Configuration

`npm start`, `npm run dev` and the migrate scripts read `.env` when it exists; a variable that is already set in the environment wins. See [`.env.example`](.env.example).

| Environment variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `3000` | Port the server listens on |
| `PUBLIC_URL` | none | Base of the short links, for example `https://short.example.com`; `BASE_URL` also works. Built from the request protocol and `Host` header when unset |
| `TRUST_PROXY` | none | `true` behind a reverse proxy, so `X-Forwarded-*` is honored |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `shortener_dev` | Database name; `shortener_test` when `NODE_ENV=test`, `shortener` in production |
| `DB_USER` | `root`; required in production | MySQL user |
| `DB_PASSWORD` | `root`; required in production | MySQL password; an empty value in development and test means no password |
| `DB_SSL` | none | `true` connects to MySQL over TLS in production |
| `DB_SSL_CA` | none | Path to a PEM file with the CA to trust when `DB_SSL=true` |

In production the app refuses to start unless `DB_USER` and `DB_PASSWORD` are set, and it does not create tables on startup. Create the database named by `DB_NAME` first, then apply the migrations with `NODE_ENV=production npm run migrate` from a full install (`npm ci`), because Sequelize CLI is a dev dependency. Deploy with `npm ci --omit=dev` and start with `NODE_ENV=production npm start`.

MySQL 8's default authentication needs TLS (or a cached login) for the first password login over TCP, so set `DB_SSL=true` to connect over TLS with certificate verification, and `DB_SSL_CA` when the server uses a self-signed certificate, such as the `ca.pem` that MySQL generates. Without `DB_SSL`, production connects without TLS.

## Testing

The suite runs against a real MySQL and recreates the `Urls` table of `shortener_test` on every run, so never point it at a database you care about. It does not read `.env`.

```bash
docker exec node-url-shortener-mysql mysql -uroot -proot -e 'CREATE DATABASE IF NOT EXISTS shortener_test'
npm test
npm run lint
```

CI runs lint and the tests on Node 24 and 26 against MySQL 8 on every push and pull request to `main`.

## Contribution

- Report issues
- Open a pull request with improvements
- Spread the word

## License

Released under the [MIT License](LICENSE).

## Support

Questions or problems? [Open an issue](https://github.com/murraco/node-url-shortener/issues).
