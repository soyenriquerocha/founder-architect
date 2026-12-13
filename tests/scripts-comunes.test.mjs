// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// Reglas comunes de todos los scripts de skills/*/scripts/*.mjs: --help sale con 0 y en español; una opción
// desconocida sale con 2; solo importan módulos «node:» o un módulo hermano de la misma carpeta scripts/ (cada script
// viaja con su skill entera); sin red y sin Math.random (el azar va con semilla para que se pueda repetir). Los módulos
// de librería (sin «#!» al principio, como montos.mjs) no tienen línea de comandos: solo se revisan sus imports.
// Además, cada script con línea de comandos responde igual si se le invoca por un enlace simbólico.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = path.join(RAIZ, "skills");
const scripts = [];
for (const s of fs.readdirSync(SKILLS)) {
  const dir = path.join(SKILLS, s, "scripts");
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".mjs"))) scripts.push(path.join(dir, f));
}
// Palabras que casi seguro aparecen en una ayuda escrita en español.
const ESPANOL = /\b(Uso|Salida|opciones?|error|archivo|carpeta)\b/i;
const IMPORTA = /^\s*import\s[^;]*?from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm;

test("scripts comunes: hay scripts que revisar", () => {
  assert.ok(scripts.length > 0);
});

for (const s of scripts) {
  const rel = path.relative(RAIZ, s);
  test(`scripts comunes: ${rel}`, () => {
    const texto = fs.readFileSync(s, "utf8");
    const esCli = texto.startsWith("#!");
    if (esCli) {
      const ayuda = spawnSync(process.execPath, [s, "--help"], { encoding: "utf8" });
      assert.equal(ayuda.status, 0, `--help salió con ${ayuda.status}: ${ayuda.stderr}`);
      assert.match(ayuda.stdout, ESPANOL, "la ayuda no parece estar en español");
      const raro = spawnSync(process.execPath, [s, "--opcion-que-no-existe"], { encoding: "utf8" });
      assert.equal(raro.status, 2, `una opción desconocida salió con ${raro.status}`);
    }
    for (const m of texto.matchAll(IMPORTA)) {
      const mod = m[1] ?? m[2] ?? m[3];
      const hermano = /^\.\/[a-z0-9-]+\.mjs$/.test(mod) && fs.existsSync(path.join(path.dirname(s), mod));
      assert.ok(mod.startsWith("node:") || hermano, `importa «${mod}»: solo se permiten módulos node: o un .mjs de la misma carpeta`);
    }
    assert.doesNotMatch(texto, /\bfetch\(|http\.request|https\.request|Math\.random/, "usa red o Math.random");
  });
}

test("scripts comunes: invocados por un enlace simbólico, responden igual (no salen con 0 sin hacer nada)", { skip: process.platform === "win32" && "en Windows crear enlaces pide permisos" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "enlace-"));
  // Un enlace a la carpeta skills/ entera: así los imports hermanos (./montos.mjs) también se resuelven.
  const enlace = path.join(dir, "skills");
  fs.symlinkSync(SKILLS, enlace, "dir");
  for (const s of scripts.filter((x) => fs.readFileSync(x, "utf8").startsWith("#!"))) {
    const porEnlace = path.join(enlace, path.relative(SKILLS, s));
    const r = spawnSync(process.execPath, [porEnlace, "--opcion-que-no-existe"], { encoding: "utf8" });
    assert.equal(r.status, 2, `${path.relative(RAIZ, s)} por enlace salió con ${r.status}`);
    const h = spawnSync(process.execPath, [porEnlace, "--help"], { encoding: "utf8" });
    assert.ok(h.stdout.trim().length > 0, `${path.relative(RAIZ, s)} por enlace no escribió nada con --help`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
});
