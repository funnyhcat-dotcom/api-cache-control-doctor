const CHECKS = [
  { id: 'cache-control', points: 10, message: 'Documents Cache-Control directives.', test: t => /(Cache-Control|cache control)/i.test(t) && /(max-age|s-maxage|no-store|no-cache|private|public|must-revalidate)/i.test(t) },
  { id: 'endpoint-policy', points: 9, message: 'Lists cache policy by endpoint/resource type.', test: t => /(endpoint|route|resource|policy|matrix|table)/i.test(t) && /(GET|POST|PUT|PATCH|DELETE|public|private)/i.test(t) },
  { id: 'etag', points: 9, message: 'Explains ETag validators.', test: t => /(ETag|entity tag|If-None-Match|weak validator|strong validator|W\/)/i.test(t) },
  { id: 'last-modified', points: 7, message: 'Explains Last-Modified validators.', test: t => /(Last-Modified|If-Modified-Since|modified since|304)/i.test(t) },
  { id: 'conditional-requests', points: 9, message: 'Covers conditional requests and 304.', test: t => /(conditional request|If-None-Match|If-Modified-Since|304|Not Modified)/i.test(t) },
  { id: 'privacy', points: 10, message: 'Protects private/sensitive data from caching.', test: t => /(private|no-store|Authorization|personal|PII|sensitive|token|Set-Cookie|user-specific)/i.test(t) },
  { id: 'cdn-shared-cache', points: 8, message: 'Explains CDN/shared cache behavior.', test: t => /(CDN|shared cache|proxy cache|s-maxage|Surrogate-Control|edge cache|Vary)/i.test(t) },
  { id: 'vary', points: 7, message: 'Documents Vary header rules.', test: t => /(Vary|Accept-Encoding|Accept-Language|Origin|Authorization|header varies)/i.test(t) },
  { id: 'invalidation', points: 8, message: 'Explains cache invalidation/purge.', test: t => /(invalidate|invalidation|purge|bust|stale|revalidate|refresh)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes concrete header examples.', test: t => /(curl|```http|```bash|HTTP\/1\.1|Cache-Control:|ETag:)/i.test(t) },
  { id: 'errors-edge-cases', points: 5, message: 'Covers edge cases and errors.', test: t => /(clock skew|stale|must-revalidate|412|precondition|range request|HEAD|weak)/i.test(t) },
  { id: 'testing-debugging', points: 4, message: 'Gives testing/debugging guidance.', test: t => /(debug|troubleshoot|curl -I|headers|DevTools|Age|X-Cache)/i.test(t) },
  { id: 'compatibility', points: 4, message: 'Mentions compatibility/versioning.', test: t => /(version|backward compatible|breaking|deprecat|migration|client behavior)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditCacheControlDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}

function buildWarnings(text) {
  const warnings = [];
  if (/(Authorization|Set-Cookie|user|PII|personal|sensitive)/i.test(text) && !/(private|no-store|Vary:\s*Authorization|Cache-Control:\s*private)/i.test(text)) warnings.push('User-specific or sensitive responses should document private/no-store caching rules.');
  if (/(CDN|shared cache|proxy)/i.test(text) && !/(s-maxage|Surrogate-Control|Vary|purge)/i.test(text)) warnings.push('Shared cache docs should define s-maxage, Vary, and purge behavior.');
  if (/(ETag|Last-Modified)/i.test(text) && !/(304|If-None-Match|If-Modified-Since|conditional)/i.test(text)) warnings.push('Validator docs should explain conditional requests and 304 responses.');
  if (/(max-age|TTL)/i.test(text) && !/(invalidate|revalidate|stale|purge)/i.test(text)) warnings.push('TTL docs should explain invalidation and revalidation.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'cache-control': 'Document Cache-Control directives such as max-age, s-maxage, private, public, no-cache, no-store, and must-revalidate.',
    'endpoint-policy': 'Add an endpoint/resource cache policy matrix for public, private, write, and user-specific routes.',
    etag: 'Explain ETag generation, strong/weak validators, If-None-Match, and when ETags change.',
    'last-modified': 'Document Last-Modified and If-Modified-Since behavior, precision, and clock-skew caveats.',
    'conditional-requests': 'Show conditional request examples and 304 Not Modified responses.',
    privacy: 'Clarify that Authorization, Set-Cookie, PII, personal, and token-bearing responses are private or no-store.',
    'cdn-shared-cache': 'Explain CDN/shared cache behavior, s-maxage, Surrogate-Control, edge caches, and proxy caches.',
    vary: 'Document Vary header rules for Accept-Encoding, Accept-Language, Origin, or Authorization.',
    invalidation: 'Explain cache invalidation, purge, revalidation, stale content, and deploy/cache-busting behavior.',
    examples: 'Add curl or raw HTTP examples showing Cache-Control, ETag, Last-Modified, If-None-Match, and 304.',
    'errors-edge-cases': 'Cover clock skew, weak validators, HEAD/range requests, preconditions, stale responses, and 412 where relevant.',
    'testing-debugging': 'Add debugging tips with curl -I, browser DevTools, Age, X-Cache, and response headers.',
    compatibility: 'Explain compatibility and versioning impact when cache headers change.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-cache-control-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
