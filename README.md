# api-cache-control-doctor

A tiny zero-dependency CLI that grades API documentation for HTTP caching. It helps teams avoid stale data, privacy leaks, broken CDNs, and confusing `304 Not Modified` behavior.

## Why people use it

Caching docs often forget the details that matter:

- Which endpoints are public, private, or `no-store`?
- Does the API support `ETag` and `If-None-Match`?
- Are `Last-Modified` and `If-Modified-Since` documented?
- Can a CDN cache authenticated responses?
- What does `Vary` include?
- How do teams debug `Age`, `X-Cache`, and stale responses?

`api-cache-control-doctor` turns those into a repeatable score.

## Run

```bash
npx api-cache-control-doctor docs/caching.md
npx api-cache-control-doctor README.md --min-score 90
npx api-cache-control-doctor docs/caching.md --json
```

No dependencies. Node.js 18+.

## What it checks

- `Cache-Control` directives: `max-age`, `s-maxage`, `private`, `public`, `no-cache`, `no-store`
- Endpoint/resource cache policy matrix
- `ETag`, strong/weak validators, and `If-None-Match`
- `Last-Modified` and `If-Modified-Since`
- Conditional requests and `304 Not Modified`
- Privacy protections for Authorization, Set-Cookie, PII, tokens, and user-specific data
- CDN/shared cache behavior and `Surrogate-Control`
- `Vary` header rules
- Invalidation, purge, stale content, and revalidation
- Raw HTTP/curl examples
- Edge cases such as clock skew, weak validators, HEAD, range requests, and `412`
- Debugging with `curl -I`, browser DevTools, `Age`, and `X-Cache`
- Compatibility and versioning impact of cache header changes

## CLI

```text
api-cache-control-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

Exit codes:

- `0` passes the minimum score
- `1` fails the minimum score
- `2` invalid CLI usage or unreadable file

## Development

```bash
npm test
npm run check
```

## License

MIT
