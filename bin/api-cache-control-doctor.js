#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditCacheControlDocs, formatReport, parseArgs } from '../src/index.js';

function main(argv) {
  let options;
  try { options = parseArgs(argv); } catch (error) { console.error(error.message); return 2; }
  if (options.help) {
    console.log(`api-cache-control-doctor

Usage:
  api-cache-control-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]

Checks API HTTP caching docs:
  - Cache-Control, ETag, Last-Modified, conditional requests, 304
  - privacy/no-store, CDN/shared cache, Vary, invalidation
  - examples, edge cases, debugging, compatibility

Examples:
  api-cache-control-doctor docs/caching.md
  api-cache-control-doctor README.md --min-score 90 --json`);
    return 0;
  }
  if (!options.file) { console.error('Missing file. Run: api-cache-control-doctor <README.md|docs.md>'); return 2; }
  let text;
  try { text = readFileSync(resolve(options.file), 'utf8'); } catch (error) { console.error(`Cannot read ${options.file}: ${error.message}`); return 2; }
  const report = auditCacheControlDocs(text, options);
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
  const passed = report.score >= options.minScore;
  if (options.expectFail) return passed ? 1 : 0;
  return passed ? 0 : 1;
}
process.exitCode = main(process.argv.slice(2));
