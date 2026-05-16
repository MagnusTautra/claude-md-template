#!/usr/bin/env npx tsx
/**
 * Syncs CLAUDE.md → AGENTS.md by stripping Claude-specific phrasing.
 *
 * Why: Codex CLI, Cursor, Gemini CLI, and other coding agents look for AGENTS.md
 * by convention. This script keeps a Claude-stripped mirror in sync so you can
 * switch tools without rebuilding context.
 *
 * Run: npx tsx scripts/sync-agents-md.ts
 *
 * Customize:
 *   - HEADER below (replace {{PROJECT_NAME}} or replace the whole string)
 *   - STRIP_SECTIONS — sections to remove entirely (e.g. Claude-only policies)
 *   - REPLACEMENTS — phrase swaps (Claude → agent, etc.)
 */

import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const root = join(import.meta.dirname, "..");
const srcPath = join(root, "CLAUDE.md");
const destPath = join(root, "AGENTS.md");

const HEADER = `# {{PROJECT_NAME}} — Project Context for Agents

> This file is auto-synced from CLAUDE.md. To update project conventions, edit CLAUDE.md first, then re-run sync:
> \`npx tsx scripts/sync-agents-md.ts\`

`;

// Sections to strip entirely (by heading text, case-insensitive substring match)
const STRIP_SECTIONS = [
  // Add any Claude-specific section headings here, e.g.:
  // "Supabase MCP policy",
  // "Skill governance",
];

// Phrase replacements [pattern, replacement]
const REPLACEMENTS: [RegExp, string][] = [
  [/Claude Code/g, "the agent harness"],
  [/\bClaude\b(?! API)/g, "the agent"],
  [/\.claude\/skills/g, ".agent-skills"],
];

function stripSections(md: string, headings: string[]): string {
  if (headings.length === 0) return md;
  const lines = md.split("\n");
  const out: string[] = [];
  let skipping = false;
  let skipDepth = 0;

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.*)/);
    if (headingMatch) {
      const depth = headingMatch[1].length;
      const title = headingMatch[2].trim();
      if (headings.some((h) => title.toLowerCase().includes(h.toLowerCase()))) {
        skipping = true;
        skipDepth = depth;
        continue;
      }
      if (skipping && depth <= skipDepth) {
        skipping = false;
      }
    }
    if (!skipping) out.push(line);
  }
  return out.join("\n");
}

function applyReplacements(md: string): string {
  let out = md;
  for (const [pattern, replacement] of REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

// ── Main ──────────────────────────────────────────────────────────────────────

const source = readFileSync(srcPath, "utf8");

// Strip the title line (we replace it with our own header)
let content = source.replace(/^#[^\n]*\n/, "");

content = stripSections(content, STRIP_SECTIONS);
content = applyReplacements(content);
content = content.trimStart();

const output = HEADER + content;

// Idempotency check
let existing = "";
try {
  existing = readFileSync(destPath, "utf8");
} catch {
  // file doesn't exist yet
}

if (existing === output) {
  console.log("AGENTS.md is already up to date — nothing changed.");
  process.exit(0);
}

writeFileSync(destPath, output, "utf8");

const oldLines = existing.split("\n").length;
const newLines = output.split("\n").length;
console.log(`AGENTS.md updated: ${oldLines} → ${newLines} lines`);
console.log(`Source: ${srcPath}`);
console.log(`Dest:   ${destPath}`);
