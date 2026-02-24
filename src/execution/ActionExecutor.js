import fs from "node:fs/promises";
import path from "node:path";
import { exec as execCb } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execCb);

async function listFilesRecursive(dir, root = dir, acc = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await listFilesRecursive(fullPath, root, acc);
    } else {
      acc.push(path.relative(root, fullPath));
    }
  }
  return acc;
}

export class ActionExecutor {
  async execute(action) {
    try {
      const target = action.resolvedTarget ?? action.target;

      switch (action.kind) {
        case "list_files": {
          const files = await listFilesRecursive(target);
          return { ok: true, files };
        }
        case "read_file": {
          const text = await fs.readFile(target, "utf8");
          return { ok: true, bytes: Buffer.byteLength(text), preview: text.slice(0, 180) };
        }
        case "write_file": {
          await fs.mkdir(path.dirname(target), { recursive: true });
          await fs.writeFile(target, action.content ?? "", "utf8");
          return { ok: true, bytesWritten: Buffer.byteLength(action.content ?? "") };
        }
        case "delete_file": {
          await fs.unlink(target);
          return { ok: true };
        }
        case "run_command": {
          const { stdout, stderr } = await exec(action.command);
          return { ok: true, stdout: stdout.trim(), stderr: stderr.trim() };
        }
        default:
          return { ok: false, error: `Unknown action kind: ${action.kind}` };
      }
    } catch (error) {
      return { ok: false, error: String(error?.message ?? error) };
    }
  }
}
