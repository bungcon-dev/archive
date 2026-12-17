import {readdir, readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {loadEnv} from 'vite';
import {pagesContentSecurityPolicy, pagesRecordsEndpoint} from './pages-policy.mjs';

const allowedFile = /^(?:index\.html|locale-init\.js|theme-init\.js|assets\/[^/]+\.(?:css|js))$/;
const forbiddenCode = /\/api(?:\/|[?"'`]|$)|["'`]\/admin(?:[\/"'`])|\.trycloudflare\.com|ARCHIVE_(?:DISCOGS_TOKEN|ADMIN_PASSWORD)|\bAuthorization\s*:/i;

export function verifyPagesFiles(files, endpoint) {
  const index = files.get('index.html') || '';
  const policy = pagesContentSecurityPolicy(endpoint).replaceAll("'", '&#39;');
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  if (!index.includes(meta) || (index.match(/content-security-policy/gi) || []).length !== 1) {
    throw new Error('Pages artifact must have exactly the expected CSP.');
  }
  if (!index.includes('/archive/assets/')) throw new Error('Pages artifact must use the /archive/ base path.');

  let endpointUses = 0;
  for (const [path, source] of files) {
    if (!allowedFile.test(path)) throw new Error('File outside the Pages artifact allowlist: ' + path);
    let remaining = path === 'index.html' ? source.replace(meta, '') : source;
    if (endpoint && path.startsWith('assets/') && path.endsWith('.js')) {
      const literal = JSON.stringify(endpoint);
      const parts = remaining.split(literal);
      endpointUses += parts.length - 1;
      remaining = parts.join('');
    }
    if (forbiddenCode.test(remaining)) throw new Error('Unexpected API, admin or credential-handling code in ' + path);
  }
  if (endpointUses !== (endpoint ? 1 : 0)) throw new Error('Pages artifact must contain only the configured public endpoint.');
}

async function readBuildFiles(root, directory = '') {
  const files = [];
  for (const entry of await readdir(root + directory, {withFileTypes:true})) {
    const name = directory + entry.name;
    if (entry.isDirectory() && name === 'assets') files.push(...await readBuildFiles(root, 'assets/'));
    else if (entry.isFile() && allowedFile.test(name)) files.push([name, await readFile(root + name, 'utf8')]);
    else throw new Error('Entry outside the Pages artifact allowlist: ' + name);
  }
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const endpoint = pagesRecordsEndpoint(loadEnv('pages', process.cwd(), 'VITE_PAGES_API_ORIGIN').VITE_PAGES_API_ORIGIN);
    verifyPagesFiles(new Map(await readBuildFiles('dist/')), endpoint);
    console.log('Pages artifact verified: ' + (endpoint ? 'one read-only records endpoint.' : 'no API endpoint.'));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
