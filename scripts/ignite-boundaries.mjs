import { readFileSync, readdirSync } from 'node:fs';
import { posix as path } from 'node:path';
import ts from 'typescript';
import process from 'node:process';

const graph = new Map();
const problems = [];
const files = readdirSync('src', { recursive: true })
  .map((s) => 'src/' + s.replaceAll('\\', '/'))
  .filter((s) => s.endsWith('.ts'));
for (const file of files) {
  const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  const edges = [];
  graph.set(file, edges);
  function visit(node) {
    const literal =
      ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
        ? node.moduleSpecifier
        : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
          ? node.arguments[0]
          : undefined;
    if (literal && ts.isStringLiteral(literal)) {
      const name = literal.text;
      const local = name.startsWith('.');
      if (
        file.startsWith('src/labs/') &&
        !local &&
        !/^@ignite\/sdk(\/(graphics|game|physics|assets|webgpu|performance|gpu|network|rendering))?$/.test(
          name,
        )
      )
        problems.push(file + ' -> ' + name);
      if (
        file.startsWith('src/labs/') &&
        local &&
        !path.join(path.dirname(file), name).startsWith('src/labs/')
      )
        problems.push(file + ' -> ' + name);
      if (
        file.startsWith('src/ignite/sdk/') &&
        /\/(runtime|fields|world|entities|platform)\.ts$/.test(file) &&
        /(physics|graphics|webgpu|game|assets|timing|@dimforge)/.test(name)
      )
        problems.push(file + ' -> ' + name);
      if (
        /sdk\/(authority|protocol|network|history|checkpoints|sessions)\.ts$/.test(file) &&
        !/^\.\/(protocol|performance|history|checkpoints)\.js$/.test(name) &&
        !(
          file.endsWith('/sessions.ts') &&
          name === './authority.js' &&
          ts.isImportDeclaration(node) &&
          node.importClause?.isTypeOnly
        )
      )
        problems.push(file + ' -> ' + name);
      const base = local ? path.join(path.dirname(file), name).replace(/\.[jt]s$/, '') : name;
      const target = files.includes(base + '.ts') ? base + '.ts' : base + '/index.ts';
      const sdk = 'src/ignite/sdk/';
      if (
        file.startsWith('src/ignite/') &&
        !(local
          ? target.startsWith('src/ignite/')
          : /^(three(\/.*)?|@dimforge\/rapier3d-compat)$/.test(name))
      )
        problems.push(file + ' -> ' + name);
      if (file.startsWith(sdk) && local && !target.startsWith(sdk))
        problems.push(file + ' -> ' + target);
      if (
        file.startsWith('src/labs/') &&
        local &&
        target.startsWith('src/ignite/') &&
        !/^src\/ignite\/sdk\/(index|physics|graphics|webgpu|assets|game)\.ts$/.test(target)
      )
        problems.push(file + ' -> ' + name);
      if (
        local &&
        !(ts.isImportDeclaration(node) && node.importClause?.isTypeOnly) &&
        !(ts.isExportDeclaration(node) && node.isTypeOnly)
      )
        edges.push(target);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
const seen = new Set(),
  stack = [];
function walk(f) {
  if (stack.includes(f)) {
    problems.push('cycle ' + [...stack.slice(stack.indexOf(f)), f].join(' -> '));
    return;
  }
  if (seen.has(f)) return;
  seen.add(f);
  stack.push(f);
  for (const child of graph.get(f) ?? []) walk(child);
  stack.pop();
}
for (const f of files) if (f.startsWith('src/ignite/')) walk(f);
for (const dependency of graph.get('src/ignite/sdk/sessions.ts') ?? [])
  problems.push('Unexpected session runtime dependency ' + dependency);
console.info(
  'IGNITE modules',
  files.filter((f) => f.startsWith('src/ignite/')).length,
  'issues',
  problems,
);
if (problems.length) process.exitCode = 1;
