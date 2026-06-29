# API HTTP caching guide

Caching is defined per endpoint. Public catalog responses can be cached by browsers and shared caches. User-specific, Authorization-bearing, Set-Cookie, PII, personal, token, or sensitive responses are always `private` or `no-store`.

## Cache policy matrix

| Method | Endpoint/resource | Cache-Control policy | Validators | Shared cache/CDN |
|---|---|---|---|---|
| GET | `/v1/catalog` | `public, max-age=60, s-maxage=300, stale-while-revalidate=30` | `ETag`, `Last-Modified` | yes |
| GET | `/v1/invoices/{id}` | `private, no-cache, must-revalidate` | `ETag` | no |
| GET | `/v1/me` | `no-store` | none | no |
| POST/PUT/PATCH/DELETE | all write routes | `no-store` | none | no |

## Cache-Control directives

Use `Cache-Control: public` only for responses that contain no user-specific data. Use `private` for authenticated user-specific responses that may be stored by a browser but not by a CDN or proxy cache. Use `no-cache` when the client may store a response but must revalidate before reuse. Use `no-store` for sensitive data, tokens, PII, payment details, and responses with `Set-Cookie`. `max-age` controls browser TTL; `s-maxage` controls shared cache TTL.

```http
HTTP/1.1 200 OK
Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=30
ETag: "catalog-a7f3"
Last-Modified: Mon, 29 Jun 2026 08:00:00 GMT
Vary: Accept-Encoding, Accept-Language
```

## ETag and Last-Modified validators

ETags are strong validators for JSON resources unless the header starts with `W/`, which means weak validator. ETags change whenever the response body changes. Clients can revalidate with `If-None-Match`. `Last-Modified` uses second precision UTC time, so clients should prefer ETag when both are present. `If-Modified-Since` is supported for older clients, with clock skew handled conservatively.

```bash
curl -I 'https://api.example.com/v1/catalog' \
  -H 'If-None-Match: "catalog-a7f3"'
```

```http
HTTP/1.1 304 Not Modified
Cache-Control: public, max-age=60, s-maxage=300
ETag: "catalog-a7f3"
```

Conditional requests using `If-None-Match` or `If-Modified-Since` return `304 Not Modified` with no body when the cached copy is still valid. Failed precondition writes may return `412` when `If-Match` is required by a separate concurrency policy.

## CDN, Vary, and shared cache behavior

The CDN respects `s-maxage` and `Surrogate-Control` when present. `Vary` must include every request header that changes the response, including `Accept-Encoding`, `Accept-Language`, `Origin`, or `Authorization`. Responses with `Authorization` are not stored by shared caches unless an endpoint explicitly documents a safe public policy.

## Invalidation and purge

Catalog cache entries are purged when a product is published, unpublished, or repriced. Deploys also trigger cache busting for generated assets. If purge fails, clients may see stale content until `s-maxage` expires, then the CDN must revalidate. Admin tools can force refresh by calling the documented purge endpoint.

## Debugging and compatibility

Use `curl -I`, browser DevTools, `Age`, `X-Cache`, `Cache-Control`, `ETag`, and `Vary` headers to troubleshoot. Changing cache headers can alter client behavior, so reducing privacy protection is a breaking change. Increasing `no-store` protection is backward compatible but may affect performance. Deprecated cache behavior is announced in versioned docs with a migration window.

## Edge cases

HEAD requests use the same caching headers as GET. Range requests are not cached unless explicitly documented. Weak validators are allowed for compressed responses. Clients should handle stale responses and `must-revalidate` failures according to HTTP semantics.
