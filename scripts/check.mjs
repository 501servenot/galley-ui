// Checks that registry.json, the prebuilt items in public/r, and the component files agree.
//   node scripts/check.mjs
import { readFile, readdir } from "node:fs/promises";

const registry = JSON.parse(await readFile("registry.json", "utf8"));
const problems = [];
const names = new Set();
for (const item of registry.items) {
  names.add(item.name);
  let built;
  try {
    built = JSON.parse(await readFile(`public/r/${item.name}.json`, "utf8"));
  } catch {
    problems.push(`${item.name}: missing public/r/${item.name}.json`);
    continue;
  }
  if (built.name !== item.name) problems.push(`${item.name}: prebuilt item is named ${built.name}`);
  for (const file of item.files) {
    const match = built.files.find((f) => f.path === file.path);
    if (!match) { problems.push(`${item.name}: ${file.path} is not in the prebuilt item`); continue; }
    let source;
    try { source = await readFile(file.path, "utf8"); } catch { problems.push(`${item.name}: missing ${file.path}`); continue; }
    if (match.content !== source) problems.push(`${item.name}: ${file.path} differs from the prebuilt item`);
    if (/from\s+["']@\//.test(source)) problems.push(`${item.name}: ${file.path} still imports from @/`);
  }
  try { await readFile(`prompts/${item.name}.md`, "utf8"); } catch { problems.push(`${item.name}: missing prompts/${item.name}.md`); }
}
for (const file of await readdir("public/r")) if (!names.has(file.replace(/\.json$/, ""))) problems.push(`public/r/${file} is not in registry.json`);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${registry.items.length} items agree.`);
