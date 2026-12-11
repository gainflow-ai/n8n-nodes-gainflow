import { cpSync, mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

const ICON_RELATIVE_PATHS = [
  "credentials/gainflow.svg",
  "credentials/gainflow.dark.svg",
  "nodes/Gainflow/gainflow.svg",
  "nodes/Gainflow/gainflow.dark.svg",
  "nodes/GainflowTrigger/gainflow.svg",
  "nodes/GainflowTrigger/gainflow.dark.svg",
] as const

for (const rel of ICON_RELATIVE_PATHS) {
  const srcPath = resolve(PKG_ROOT, "src", rel)
  const destPath = resolve(PKG_ROOT, "dist", rel)
  mkdirSync(dirname(destPath), { recursive: true })
  cpSync(srcPath, destPath)
}
