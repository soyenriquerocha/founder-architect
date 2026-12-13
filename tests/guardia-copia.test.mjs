// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// La carpeta del agente que arma «empezar» lleva su propia guardia en .claude/hooks/. Tiene que ser idéntica, byte a
// byte, a la del plugin (scripts/): si alguien cambia una regla aquí y olvida copiarla allá, esta prueba lo frena.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

for (const archivo of ["guardia.mjs", "guardia-reglas.json"]) {
  test(`plantilla-agente/.claude/hooks/${archivo} es idéntico a scripts/${archivo}`, () => {
    const original = path.join(RAIZ, "scripts", archivo);
    const copia = path.join(RAIZ, "plantilla-agente", ".claude", "hooks", archivo);
    assert.ok(fs.existsSync(copia), `falta la copia: ${copia}`);
    assert.ok(fs.readFileSync(copia).equals(fs.readFileSync(original)), `${archivo} no es igual: cópialo otra vez desde scripts/`);
  });
}

test("la plantilla registra su guardia con $CLAUDE_PROJECT_DIR", () => {
  const ajustes = JSON.parse(fs.readFileSync(path.join(RAIZ, "plantilla-agente", ".claude", "settings.json"), "utf8"));
  const comandos = ajustes.hooks.PreToolUse.flatMap((g) => g.hooks.map((h) => h.command));
  assert.ok(comandos.some((c) => c.includes("$CLAUDE_PROJECT_DIR/.claude/hooks/guardia.mjs")));
});

test("la copia del proyecto (sin plugin) manda a una ruta que existe para --revisar, y esa ruta se acepta", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agente-"));
  const hooks = path.join(dir, ".claude", "hooks");
  fs.mkdirSync(hooks, { recursive: true });
  for (const a of ["guardia.mjs", "guardia-reglas.json"]) fs.copyFileSync(path.join(RAIZ, "scripts", a), path.join(hooks, a));
  const r = spawnSync(process.execPath, [path.join(hooks, "guardia.mjs")], { input: JSON.stringify({ tool_name: "Read", tool_input: { file_path: ".env" } }), encoding: "utf8" });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  const m = /node "([^"]+)" --revisar NOMBRE/.exec(r.stderr);
  assert.ok(m, r.stderr);
  assert.ok(!m[1].includes("CLAUDE_PLUGIN_ROOT"), m[1]);
  assert.ok(fs.existsSync(m[1]), `no existe: ${m[1]}`);
  const { RE_REVISAR } = await import(path.join(hooks, "guardia.mjs"));
  assert.ok(RE_REVISAR.test(`node "${m[1]}" --revisar STRIPE_SECRET_KEY`));
});
