/**
 * Audit / offload public media currently hosted in Supabase Storage.
 *
 * Why: public Storage URLs are served through Supabase's CDN and count toward
 * the Free-plan cached egress quota. New uploads are compressed, immutable and
 * PWA-cached, but media already in Supabase should be moved into the site's own
 * public/ directory so GitHub Pages serves it instead.
 *
 * Safe by default:
 *   node scripts/offload-supabase-media.mjs
 *       Read-only audit of database rows that still reference Supabase Storage.
 *
 *   node scripts/offload-supabase-media.mjs --download
 *       Download referenced public files into public/media/offloaded/ and
 *       optionally write a review SQL file with --sql <path>. No DB changes.
 *
 *   node scripts/offload-supabase-media.mjs --apply --confirm-deployed
 *       Update the database columns to /media/offloaded/... via the service-role
 *       REST API. Requires every referenced file to already exist under
 *       public/media/offloaded/ AND the explicit --confirm-deployed flag.
 *       Commit + push + wait for GitHub Pages deployment BEFORE running apply,
 *       otherwise visitors would hit a temporary 404. Use --sql <file> during
 *       audit/download to generate an equivalent SQL file for manual review.
 *
 * Environment:
 *   SUPABASE_SERVICE_ROLE_KEY  required for DB queries/updates. Keep it only in
 *                              the current shell session; NEVER commit it.
 *   VITE_SUPABASE_URL or SUPABASE_URL (falls back to reading VITE_SUPABASE_URL
 *                              from the local .env file).
 *
 * Privacy: only public content tables are offloaded (news, hero slides,
 * documents, teacher/profile avatars). Applicant PII in `applications` /
 * `application-documents` is never read or exported by this script.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OFFLOAD_ROOT = path.join(REPO_ROOT, 'public', 'media', 'offloaded');
const PUBLIC_URL_PREFIX = '/media/offloaded';
const DEFAULT_MAX_MB = 25;

const args = new Set(process.argv.slice(2));
const getArgValue = (flag) => {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
};

const mode = args.has('--apply') ? 'apply' : args.has('--download') ? 'download' : 'audit';
const confirmDeployed = args.has('--confirm-deployed');
const forceDownload = args.has('--force');
const sqlOutputPath = getArgValue('--sql');
const maxMb = Number(getArgValue('--max-mb') || DEFAULT_MAX_MB);
const maxBytes = Math.max(1, maxMb) * 1024 * 1024;

const TARGETS = [
  { table: 'news', key: 'id', columns: ['image_url', 'facebook_embed'] },
  { table: 'hero_slides', key: 'id', columns: ['media_url'] },
  { table: 'documents', key: 'id', columns: ['file_url'] },
  { table: 'profiles', key: 'id', columns: ['avatar_url'] },
  { table: 'teachers', key: 'id', columns: ['avatar_url'] },
];

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v', 'mkv', 'avi', 'flv', '3gp', 'wmv', 'ogg']);

async function readEnvValue(key) {
  if (process.env[key]) return process.env[key];
  try {
    const envText = await readFile(path.join(REPO_ROOT, '.env'), 'utf8');
    for (const line of envText.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match || match[1] !== key) continue;
      return match[2].trim().replace(/^['"]|['"]$/g, '');
    }
  } catch {
    // .env optional when env vars are provided by the shell
  }
  return '';
}

const supabaseUrl = (await readEnvValue('SUPABASE_URL') || await readEnvValue('VITE_SUPABASE_URL')).replace(/\/+$/, '');
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl) {
  console.error('Missing Supabase URL. Set SUPABASE_URL or VITE_SUPABASE_URL.');
  process.exit(1);
}
if (!serviceRoleKey) {
  console.error(
    'Missing SUPABASE_SERVICE_ROLE_KEY. Set it only in this shell session, for example:\n' +
    '  PowerShell: $env:SUPABASE_SERVICE_ROLE_KEY = "<service-role-key>"\n' +
    '  bash:       SUPABASE_SERVICE_ROLE_KEY="<service-role-key>" node scripts/offload-supabase-media.mjs'
  );
  process.exit(1);
}

let supabaseHost;
try {
  supabaseHost = new URL(supabaseUrl).host;
} catch {
  console.error('Invalid Supabase URL.');
  process.exit(1);
}

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const STORAGE_URL_REGEX = new RegExp(
  `https?:\\/\\/${escapeRegExp(supabaseHost)}\\/storage\\/v1\\/object\\/public\\/[^\\s"'<>\\\\]+`,
  'gi'
);

function parseStorageUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.host !== supabaseHost) return null;
    const match = parsed.pathname.match(/^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
    if (!match) return null;
    const bucket = decodeURIComponent(match[1]);
    const objectPath = decodeURIComponent(match[2]);
    if (!objectPath || objectPath.split('/').some((segment) => segment === '..' || segment === '.')) return null;
    return { bucket, objectPath, url: `${parsed.origin}${parsed.pathname}` };
  } catch {
    return null;
  }
}

function sanitizeSegment(segment) {
  const cleaned = segment.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+$/, '_') || '_';
  if (cleaned === segment) return cleaned;
  // Preserve uniqueness when non-ASCII/unsafe characters are replaced
  // (e.g. Thai filenames or names containing spaces must not collide).
  const hash = createHash('sha1').update(segment).digest('hex').slice(0, 8);
  const dot = cleaned.lastIndexOf('.');
  if (dot > 0 && dot < cleaned.length - 1) {
    return `${cleaned.slice(0, dot)}-${hash}${cleaned.slice(dot)}`;
  }
  return `${cleaned}-${hash}`;
}

function toLocalRelPath(bucket, objectPath) {
  const segments = objectPath.split('/').filter(Boolean).map(sanitizeSegment);
  return [sanitizeSegment(bucket), ...segments].join('/');
}

function toPublicUrl(relPath) {
  const encoded = relPath.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  return `${PUBLIC_URL_PREFIX}/${encoded}`;
}

function getExtension(objectPath) {
  const match = objectPath.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || '';
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function restRequest(pathname, options = {}) {
  const response = await fetch(`${supabaseUrl}${pathname}`, {
    ...options,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const body = (await response.text().catch(() => '')).slice(0, 400);
    throw new Error(`Supabase REST ${response.status} ${response.statusText}: ${body}`);
  }
  return response;
}

async function fetchRows(table, key, columns) {
  const select = [key, ...columns].join(',');
  const rows = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const response = await restRequest(
      `/rest/v1/${table}?select=${encodeURIComponent(select)}&order=${encodeURIComponent(`${key}.asc`)}&limit=${pageSize}&offset=${offset}`
    );
    const page = await response.json();
    if (!Array.isArray(page) || page.length === 0) break;
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

async function headSize(url) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (!response.ok) return { ok: false, status: response.status };
    const length = Number(response.headers.get('content-length') || 0);
    return { ok: true, status: response.status, size: Number.isFinite(length) ? length : 0 };
  } catch (error) {
    return { ok: false, status: 0, error: error.message };
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sqlLiteral(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

const run = async () => {
if (mode === 'apply' && !confirmDeployed) {
  console.error(
    'Refusing to update the database without --confirm-deployed.\n' +
    'Stage the files with --download, commit + push them, wait for GitHub Pages deployment, then rerun with --apply --confirm-deployed.'
  );
  return 1;
}

console.log(`Mode: ${mode} (${mode === 'audit' ? 'read-only' : mode === 'download' ? 'writes local files only' : 'database update only (files must already be deployed)'})`);
console.log(`Supabase host: ${supabaseHost}`);

// 1) Scan public content tables for Supabase Storage URLs.
const references = new Map(); // rawUrl -> { bucket, objectPath, url, relPath, publicPath, rows: [...] }
const rowUpdates = [];
const skippedVideos = new Set();
const scanFailures = [];

for (const target of TARGETS) {
  let rows;
  try {
    rows = await fetchRows(target.table, target.key, target.columns);
  } catch (error) {
    scanFailures.push(`${target.table}: ${error.message}`);
    console.warn(`[skip] ${target.table}: ${error.message}`);
    continue;
  }

  for (const row of rows) {
    const changed = {};
    for (const column of target.columns) {
      const value = row[column];
      if (typeof value !== 'string' || !value) continue;
      const matches = value.match(STORAGE_URL_REGEX);
      if (!matches || matches.length === 0) continue;

      let nextValue = value;
      let columnChanged = false;
      for (const rawUrl of new Set(matches)) {
        const parsed = parseStorageUrl(rawUrl);
        if (!parsed) continue;

        const ext = getExtension(parsed.objectPath);
        if (VIDEO_EXTENSIONS.has(ext)) {
          skippedVideos.add(rawUrl);
          continue;
        }

        const relPath = toLocalRelPath(parsed.bucket, parsed.objectPath);
        const publicPath = toPublicUrl(relPath);
        if (!references.has(rawUrl)) {
          references.set(rawUrl, {
            ...parsed,
            rawUrl,
            relPath,
            publicPath,
            extension: ext || 'bin',
            sources: [],
          });
        }
        references.get(rawUrl).sources.push(`${target.table}.${column}#${row[target.key]}`);
        nextValue = nextValue.split(rawUrl).join(publicPath);
        columnChanged = true;
      }
      if (columnChanged && nextValue !== value) {
        changed[column] = nextValue;
      }
    }
    if (Object.keys(changed).length > 0) {
      rowUpdates.push({ target, keyValue: row[target.key], changed });
    }
  }
}

const refs = [...references.values()];
console.log(`\nUnique Supabase public files referenced by content tables: ${refs.length}`);
console.log(`Rows that would be rewritten: ${rowUpdates.length}`);
if (skippedVideos.size > 0) {
  console.log(`Skipped video URLs (${skippedVideos.size}) — move videos to YouTube or host separately:`);
  for (const url of skippedVideos) console.log(`  - ${url}`);
}
if (scanFailures.length > 0) {
  console.warn(`\nWarning: could not read ${scanFailures.length} table(s): ${scanFailures.join('; ')}`);
}
if (refs.length === 0) {
  if (scanFailures.length > 0) {
    console.error(
      '\nAudit incomplete: one or more tables could not be read (for example while Supabase is restricted with HTTP 402).\n' +
      'No files were downloaded and the database was not changed. Rerun after access is restored.'
    );
    return 1;
  }
  console.log('No Supabase-hosted public media found in content tables. Nothing to offload.');
  return 0;
}
if (mode !== 'audit' && scanFailures.length > 0) {
  console.error('\nRefusing to download/apply because one or more content tables could not be read. No changes were made.');
  return 1;
}

// 2) Check sizes of referenced objects (HEAD only; no body download).
let totalBytes = 0;
let unknownSizeCount = 0;
for (const group of chunk(refs, 6)) {
  await Promise.all(group.map(async (ref) => {
    const result = await headSize(ref.url);
    ref.head = result;
    if (result.ok) {
      ref.size = result.size;
      totalBytes += result.size;
    } else {
      unknownSizeCount += 1;
    }
  }));
}

const byBucket = new Map();
for (const ref of refs) {
  const current = byBucket.get(ref.bucket) || { count: 0, bytes: 0 };
  current.count += 1;
  current.bytes += ref.size || 0;
  byBucket.set(ref.bucket, current);
}
for (const [bucket, info] of byBucket) {
  console.log(`  ${bucket}: ${info.count} file(s), ${formatBytes(info.bytes)}`);
}
console.log(`Total referenced size: ${formatBytes(totalBytes)}${unknownSizeCount ? ` (${unknownSizeCount} HEAD request(s) failed)` : ''}`);

const firstFailure = refs.find((ref) => ref.head && !ref.head.ok);
if (firstFailure) {
  console.warn(
    `\nWarning: HEAD ${firstFailure.url} returned ${firstFailure.head.status}. ` +
    'If Supabase is still restricted (HTTP 402), wait for the quota reset/support before downloading or applying.'
  );
}

const oversize = refs.filter((ref) => (ref.size || 0) > maxBytes);
if (oversize.length > 0) {
  console.log(`Skipped files larger than ${maxMb} MB (use --max-mb to raise):`);
  for (const ref of oversize) console.log(`  - ${ref.relPath} (${formatBytes(ref.size)})`);
}
const downloadable = refs.filter((ref) => (ref.size || 0) <= maxBytes);

// 3) Build SQL preview if requested.
if (sqlOutputPath && scanFailures.length > 0) {
  console.warn('SQL preview skipped because some tables could not be read.');
}
if (sqlOutputPath && scanFailures.length === 0) {
  const lines = [
    '-- P-BAC public media offload SQL',
    `-- Generated: ${new Date().toISOString()}`,
    `-- Host: ${supabaseHost}`,
    '-- Review before running. Deploy public/media/offloaded files FIRST.',
    '',
  ];
  for (const update of rowUpdates) {
    const sets = Object.entries(update.changed)
      .map(([column, value]) => `${column} = ${sqlLiteral(value)}`)
      .join(', ');
    lines.push(
      `update public.${update.target.table} set ${sets} where ${update.target.key} = ${sqlLiteral(update.keyValue)};`
    );
  }
  const resolvedSqlPath = path.resolve(REPO_ROOT, sqlOutputPath);
  await mkdir(path.dirname(resolvedSqlPath), { recursive: true });
  await writeFile(resolvedSqlPath, `${lines.join('\n')}\n`, 'utf8');
  console.log(`SQL preview written: ${path.relative(REPO_ROOT, resolvedSqlPath)}`);
}

if (mode === 'audit') {
  if (scanFailures.length > 0) {
    console.error('\nAudit incomplete: some tables could not be read (no files downloaded, database unchanged).');
    return 1;
  }
  console.log('\nAudit complete (no files downloaded, database unchanged).');
  console.log('Next: run with --download (and optionally --sql <file>) to stage local copies.');
  return 0;
}

// 4a) Download mode: stage referenced files into public/media/offloaded/.
let failedDownloads = 0;
let missingLocal = 0;

if (mode === 'download') {
  let downloaded = 0;
  let skippedExisting = 0;
  for (const ref of downloadable) {
    const targetPath = path.join(OFFLOAD_ROOT, ...ref.relPath.split('/'));
    if (!forceDownload) {
      try {
        const existing = await stat(targetPath);
        if (existing.isFile() && existing.size > 0) {
          skippedExisting += 1;
          ref.localReady = true;
          continue;
        }
      } catch {
        // file does not exist yet
      }
    }

    try {
      const response = await fetch(ref.url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0) throw new Error('empty response');
      await mkdir(path.dirname(targetPath), { recursive: true });
      await writeFile(targetPath, buffer);
      downloaded += 1;
      ref.localReady = true;
      console.log(`  downloaded ${ref.relPath} (${formatBytes(buffer.length)})`);
    } catch (error) {
      failedDownloads += 1;
      console.warn(`  [failed] ${ref.relPath}: ${error.message}`);
    }
  }

  console.log(`\nDownload summary: ${downloaded} downloaded, ${skippedExisting} already present, ${failedDownloads} failed, ${oversize.length} skipped (oversize).`);
  if (failedDownloads > 0) {
    console.error('Some files failed to download. Fix access/connectivity before deploying/applying.');
  }
  if (downloaded > 0 || skippedExisting > 0) {
    console.log('Next: review/commit public/media/offloaded/, push so GitHub Pages deploys the files, THEN run --apply --confirm-deployed.');
  }
  return failedDownloads > 0 ? 1 : 0;
}

// 4b) Apply mode never downloads. It checks that every referenced file is already
// staged locally (so it is part of the commit that should have been deployed).
if (mode === 'apply') {
  for (const ref of downloadable) {
    const targetPath = path.join(OFFLOAD_ROOT, ...ref.relPath.split('/'));
    try {
      const existing = await stat(targetPath);
      if (existing.isFile() && existing.size > 0) {
        ref.localReady = true;
      } else {
        missingLocal += 1;
        console.warn(`  [missing] ${ref.relPath}`);
      }
    } catch {
      missingLocal += 1;
      console.warn(`  [missing] ${ref.relPath}`);
    }
  }
  if (missingLocal > 0) {
    console.error(
      `\n${missingLocal} referenced file(s) are not staged under public/media/offloaded/. ` +
      'Run --download first, commit + deploy, then rerun --apply --confirm-deployed. No database changes were made.'
    );
    return 1;
  }
}

// 5) Rewrite DB rows only for URLs whose local copies are confirmed staged.
const readyPathSet = new Set(
  downloadable.filter((ref) => ref.localReady).map((ref) => ref.publicPath)
);
const applicableUpdates = rowUpdates.filter((update) =>
  Object.values(update.changed).every((value) => {
    const urls = value.match(new RegExp(`${escapeRegExp(PUBLIC_URL_PREFIX)}\\/[^\\s"'<>\\\\]+`, 'gi')) || [];
    return urls.every((url) => readyPathSet.has(url));
  })
);
const skippedRowCount = rowUpdates.length - applicableUpdates.length;

if (applicableUpdates.length === 0) {
  console.warn('\nNo database updates applied.');
  return 1;
}

console.log(`\nApplying ${applicableUpdates.length} database row update(s)` + (skippedRowCount > 0 ? ` (${skippedRowCount} row(s) skipped because a referenced file was not staged)` : '') + '...');
let applied = 0;
let applyFailed = 0;
for (const update of applicableUpdates) {
  const { target, keyValue, changed } = update;
  try {
    await restRequest(
      `/rest/v1/${target.table}?${encodeURIComponent(target.key)}=eq.${encodeURIComponent(keyValue)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(changed),
      }
    );
    applied += 1;
    console.log(`  updated ${target.table} ${keyValue}`);
  } catch (error) {
    applyFailed += 1;
    console.error(`  [failed] ${target.table} ${keyValue}: ${error.message}`);
  }
}

console.log(`\nApply summary: ${applied} row(s) updated, ${applyFailed} failed, ${skippedRowCount} skipped.`);
if (applied > 0) {
  console.log('Verify the public website now loads /media/offloaded/... assets with no Supabase Storage requests.');
  console.log('Keep the original files in Supabase Storage as a backup until verification is complete.');
}
return applyFailed > 0 ? 1 : 0;
};

process.exitCode = (await run()) ?? 0;
