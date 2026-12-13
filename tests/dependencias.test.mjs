// Copyright (c) 2026 Enrique Rocha (@soyenriquerocha) · tododeia.com
// SPDX-License-Identifier: MIT
// Dependencias entre skills: cada ruta «${CLAUDE_SKILL_DIR}/scripts/x.mjs» o «${CLAUDE_SKILL_DIR}/../<skill>/scripts/x.mjs»
// citada en un SKILL.md tiene que existir; si no, la skill pide correr un script que no está.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = path.join(RAIZ, "skills");
const RUTA = /\$\{CLAUDE_SKILL_DIR\}\/((?:\.\.\/[a-z0-9-]+\/)?scripts\/[A-Za-z0-9_.-]+\.mjs)/g;

const skills = fs.readdirSync(SKILLS).filter((s) => fs.existsSync(path.join(SKILLS, s, "SKILL.md")));

test("dependencias: cada script citado en un SKILL.md existe", () => {
  const rotas = [];
  let vistas = 0;
  for (const s of skills) {
    const texto = fs.readFileSync(path.join(SKILLS, s, "SKILL.md"), "utf8");
    for (const m of texto.matchAll(RUTA)) {
      vistas++;
      const destino = path.resolve(SKILLS, s, m[1]);
      if (!fs.existsSync(destino)) rotas.push(`${s}/SKILL.md → ${m[1]}`);
    }
  }
  assert.ok(vistas > 0, "no encontré ninguna ruta de script en los SKILL.md");
  assert.deepEqual(rotas, []);
});

test("dependencias: las tres llamadas entre skills están donde se esperan", () => {
  const esperadas = {
    marketing: ["../oferta/scripts/promesas.mjs", "../cfo/scripts/numeros.mjs"],
    marca: ["../oferta/scripts/promesas.mjs"],
    "plan-de-negocio": ["../oferta/scripts/promesas.mjs"],
    operaciones: ["../cfo/scripts/numeros.mjs"],
    lanzamiento: ["../panel-compradores/scripts/panel.mjs"],
  };
  for (const [s, rutas] of Object.entries(esperadas)) {
    const archivo = path.join(SKILLS, s, "SKILL.md");
    if (!fs.existsSync(archivo)) continue;
    const texto = fs.readFileSync(archivo, "utf8");
    for (const r of rutas) assert.ok(texto.includes(`\${CLAUDE_SKILL_DIR}/${r}`), `${s} debería citar ${r}`);
  }
});
