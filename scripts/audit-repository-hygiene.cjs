#!/usr/bin/env node
'use strict';
// Read-only repository hygiene inventory. No network, deletion or Git operations.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const ignored = new Set(['.git', 'node_modules', '.expo', 'dist', 'build', 'coverage', '.next', '.cache']);
const entries = [];
const errors = [];
function walk(dir) {
  let children;
  try { children = fs.readdirSync(dir, { withFileTypes: true }); }
  catch (error) { errors.push({ path: path.relative(root, dir), error: error.code }); return; }
  for (const child of children) {
    if (ignored.has(child.name)) continue;
    const absolute = path.join(dir, child.name);
    if (child.isSymbolicLink()) continue;
    if (child.isDirectory()) { walk(absolute); continue; }
    if (!child.isFile()) continue;
    try {
      const stat = fs.statSync(absolute);
      const hash = crypto.createHash('sha256').update(fs.readFileSync(absolute)).digest('hex');
      entries.push({ path: path.relative(root, absolute).split(path.sep).join('/'), bytes: stat.size, sha256: hash });
    } catch (error) { errors.push({ path: path.relative(root, absolute), error: error.code }); }
  }
}
walk(root);
entries.sort((a,b) => a.path.localeCompare(b.path));
const groups = new Map();
for (const file of entries) {
  const key = file.bytes + ':' + file.sha256;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(file.path);
}
const exactDuplicates = [...groups.entries()].filter(([,paths])=>paths.length>1)
  .map(([key,paths])=>({ bytesPerFile: Number(key.split(':')[0]), paths }))
  .sort((a,b)=>b.bytesPerFile*(b.paths.length-1)-a.bytesPerFile*(a.paths.length-1));
const documentation = entries.filter(f=>/\.(md|mdx|txt)$/i.test(f.path))
  .sort((a,b)=>b.bytes-a.bytes);
// Report repeated long lines in Markdown without treating them as safe-to-delete.
const longLineOwners = new Map();
for (const file of documentation.filter(f=>/\\.md$/i.test(f.path))) {
  let content;
  try { content = fs.readFileSync(path.join(root, file.path), 'utf8'); }
  catch (error) { errors.push({ path: file.path, error: error.code }); continue; }
  for (const line of new Set(content.split(/\\r?\\n/).map(x=>x.trim()).filter(x=>x.length>=80))) {
    const key = crypto.createHash('sha256').update(line).digest('hex');
    const item = longLineOwners.get(key) || { characters: line.length, paths: [] };
    item.paths.push(file.path);
    longLineOwners.set(key, item);
  }
}
const repeatedDocumentationLines = [...longLineOwners.values()].filter(x=>x.paths.length>1);
const documentationOverlap = {
  minimumLineCharacters: 80,
  repeatedDistinctLines: repeatedDocumentationLines.length,
  repeatedCharacters: repeatedDocumentationLines.reduce((sum,x)=>sum+x.characters*(x.paths.length-1),0),
  topExamples: repeatedDocumentationLines.sort((a,b)=>b.characters*(b.paths.length-1)-a.characters*(a.paths.length-1)).slice(0,25)
};
const report = {
  scope: root,
  readOnly: true,
  fileCount: entries.length,
  totalWorkingTreeBytes: entries.reduce((n,f)=>n+f.bytes,0),
  exactDuplicateGroups: exactDuplicates,
  theoreticalDuplicateWorkingTreeBytes: exactDuplicates.reduce((n,g)=>n+g.bytesPerFile*(g.paths.length-1),0),
  largestDocuments: documentation.slice(0,25),
  documentationOverlap,
  errors,
  caveats: [
    'Equal hashes show byte-identical files, not that either copy is unused.',
    'Removing tracked files does not erase their bytes from Git history.',
    'Generated/build directories are excluded; binary and Git-history audits are separate.',
    'Repeated Markdown lines are evidence of overlap, not permission to delete context.',
    'No file, branch, commit or comment is modified.'
  ]
};
process.stdout.write(JSON.stringify(report,null,2)+'\n');
if (errors.length) process.exitCode = 1;
