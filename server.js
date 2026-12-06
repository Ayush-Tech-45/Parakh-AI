import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const PORT = Number(process.env.PORT) || 10000;
const HOST = '0.0.0.0';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, 'dist');

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'parakh-ai', timestamp: new Date().toISOString() });
});

const GITHUB_API = 'https://api.github.com';
const ignoredDirectories = new Set(['.git', 'node_modules', 'vendor', 'dist', 'build', '.next', 'coverage']);
const textFileLimit = 200 * 1024;

async function githubRequest(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const error = new Error(response.status === 404 ? 'Repository or requested resource was not found or is not publicly accessible.' : response.status === 403 ? 'GitHub API rate limit or access restriction reached. Add GITHUB_TOKEN to the server environment and retry.' : `GitHub API request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return response;
}

function buildTree(entries) {
  const root = new Map();
  for (const entry of entries) {
    if (entry.type !== 'blob' || ignoredDirectories.has(entry.path.split('/')[0])) continue;
    const parts = entry.path.split('/');
    let level = root;
    let currentPath = '';
    parts.forEach((part, index) => {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const isFile = index === parts.length - 1;
      if (!level.has(part)) {
        level.set(part, isFile
          ? { path: currentPath, name: part, type: 'file', size: entry.size ? `${(entry.size / 1024).toFixed(1)} KB` : undefined }
          : { path: currentPath, name: part, type: 'dir', children: [] });
      }
      if (!isFile) {
        const node = level.get(part);
        if (!node.childrenMap) node.childrenMap = new Map();
        level = node.childrenMap;
      }
    });
  }
  const convert = (map) => [...map.values()].map((node) => {
    if (node.childrenMap) {
      node.children = convert(node.childrenMap);
      delete node.childrenMap;
    }
    return node;
  });
  return convert(root);
}

app.post('/api/github/repository', async (req, res) => {
  const owner = String(req.body?.owner || '').trim();
  const repo = String(req.body?.repo || '').trim();
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(owner) || !/^[A-Za-z0-9_.-]{1,100}$/.test(repo)) {
    return res.status(400).json({ error: 'A valid GitHub owner and repository name are required.' });
  }

  try {
    const encodedOwner = encodeURIComponent(owner);
    const encodedRepo = encodeURIComponent(repo);
    const base = `${GITHUB_API}/repos/${encodedOwner}/${encodedRepo}`;
    const metadataResponse = await githubRequest(base);
    const metadata = await metadataResponse.json();
    if (metadata.private) return res.status(403).json({ error: 'Private repositories are not supported yet. Connect a public repository.' });

    const treeResponse = await githubRequest(`${base}/git/trees/${encodeURIComponent(metadata.default_branch)}?recursive=1`);
    const treeData = await treeResponse.json();
    if (treeData.truncated) {
      return res.status(413).json({ error: 'This repository is too large for the current explorer limit. Try a smaller repository.' });
    }

    const entries = (treeData.tree || []).filter((item) => item.type === 'blob' && !ignoredDirectories.has(item.path.split('/')[0]));
    const files = entries.filter((item) => item.size <= textFileLimit);
    const readmeEntry = files.find((item) => /^readme(?:\.|$)/i.test(item.path) && !item.path.includes('/'));
    let readmePreview = `# ${metadata.name}\n\nNo README.md was found in the repository root.`;
    if (readmeEntry) {
      const readmeResponse = await githubRequest(`${base}/contents/${readmeEntry.path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(metadata.default_branch)}`);
      const readmeData = await readmeResponse.json();
      if (readmeData.encoding === 'base64' && readmeData.content) {
        readmePreview = Buffer.from(readmeData.content, 'base64').toString('utf8').slice(0, 30000);
      }
    }

    const manifestNames = new Set(['package.json', 'requirements.txt', 'pyproject.toml', 'Pipfile', 'Cargo.toml', 'go.mod']);
    const manifestEntries = files.filter((item) => manifestNames.has(item.path.split('/').pop()));
    const dependencies = [];
    for (const item of manifestEntries.slice(0, 8)) {
      try {
        const response = await githubRequest(`${base}/contents/${item.path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(metadata.default_branch)}`);
        const file = await response.json();
        const content = file.encoding === 'base64' ? Buffer.from(file.content || '', 'base64').toString('utf8') : '';
        if (item.path.endsWith('package.json')) {
          const pkg = JSON.parse(content);
          for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
            dependencies.push({ name, version: String(version), purpose: 'Declared in package.json' });
          }
        } else if (item.path.endsWith('requirements.txt')) {
          for (const line of content.split('\n').map((value) => value.trim()).filter((value) => value && !value.startsWith('#'))) {
            const [name, version = 'unspecified'] = line.split(/==|>=|~=|<=/);
            dependencies.push({ name: name.trim(), version: version.trim(), purpose: 'Declared in requirements.txt' });
          }
        } else {
          dependencies.push({ name: item.path.split('/').pop(), version: 'manifest detected', purpose: 'Dependency manifest present; detailed parsing pending' });
        }
      } catch {
        // A malformed or inaccessible manifest should not prevent repository connection.
      }
    }

    const topLevel = new Map();
    for (const entry of entries) {
      const first = entry.path.split('/')[0];
      if (entry.path.includes('/')) topLevel.set(first, (topLevel.get(first) || 0) + 1);
    }
    const modules = [...topLevel.entries()].map(([name, count]) => ({
      path: `${name}/`,
      summary: `${count} tracked files in this top-level directory`,
      loc: 0,
    }));
    const languages = metadata.language ? [metadata.language] : [];
    const testFiles = entries.filter((item) => /(^|\/)(test|tests|__tests__)(\/|$)|\.(test|spec)\./i.test(item.path));
    const repoId = `repo-${owner}-${repo}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    res.json({
      repository: {
        id: repoId,
        name: metadata.name,
        fullName: metadata.full_name,
        url: metadata.html_url,
        description: metadata.description || 'No repository description provided.',
        language: metadata.language || 'Not detected',
        stars: metadata.stargazers_count || 0,
        defaultBranch: metadata.default_branch,
        readmePreview,
        dependencies: dependencies.slice(0, 100),
        modules,
        fileTree: buildTree(entries),
        fileCount: entries.length,
        testFileCount: testFiles.length,
        languages,
        isPrivate: metadata.private,
        analysisMode: 'live_github_repository',
      },
      source: 'GitHub REST API',
    });
  } catch (error) {
    console.error('[PARAKH AI] GitHub repository lookup failed:', error);
    res.status(error.status || 502).json({ error: error.message || 'Unable to retrieve repository data from GitHub.' });
  }
});

app.use(express.static(distPath, {
  index: false,
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  },
}));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path === '/health') return next();
  res.sendFile(path.join(distPath, 'index.html'), (error) => { if (error) next(error); });
});

app.use((err, _req, res, _next) => {
  console.error('[PARAKH AI] Request error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, HOST, () => {
  console.log(`PARAKH AI server listening on http://${HOST}:${PORT}`);
});
