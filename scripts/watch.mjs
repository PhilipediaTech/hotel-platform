// Runs a Node script and restarts it when a source file is saved:
//   node ../../scripts/watch.mjs --watch-dir=src [--watch-dir=…] [node options] src/server.ts
// Used instead of `node --watch`: on Windows that also restarts when a file is only read (its
// last-access time moves), which dropped the request that was being answered.
import { spawn } from 'node:child_process';
import { readdirSync, statSync, watch } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FLAG = '--watch-dir=';

/** What a save changes and a read does not; null when it is gone. @param {string} file */
function stamp(file) {
  const stat = statSync(file, { throwIfNoEntry: false });
  return stat?.isFile() ? `${stat.mtimeMs}:${stat.size}` : null;
}

/**
 * Remembers every file under `dirs`; the returned function says whether one was really
 * saved, added or removed since it was last asked.
 * @param {string[]} dirs
 * @returns {(file: string) => boolean}
 */
export function createChangeCheck(dirs) {
  /** @type {Map<string, string | null>} */
  const seen = new Map();
  for (const dir of dirs) {
    for (const entry of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
      const file = path.resolve(dir, entry);
      const now = stamp(file);
      if (now) seen.set(file, now);
    }
  }
  return (file) => {
    const full = path.resolve(file);
    const now = stamp(full);
    if (now === (seen.get(full) ?? null)) return false;
    seen.set(full, now);
    return true;
  };
}

/** @param {string[]} argv */
function main(argv) {
  const dirs = argv.filter((a) => a.startsWith(FLAG)).map((a) => a.slice(FLAG.length));
  const args = argv.filter((a) => !a.startsWith(FLAG));
  const changed = createChangeCheck(dirs);
  let restarting = false;
  let child = start();

  function start() {
    const next = spawn(process.execPath, args, { stdio: 'inherit' });
    next.on('exit', (code) => {
      if (restarting) {
        restarting = false;
        child = start();
      } else {
        console.log(`Stopped (code ${code ?? 'signal'}). Save a file to start it again.`);
      }
    });
    return next;
  }

  /** @type {NodeJS.Timeout | undefined} */
  let timer;
  /** @param {string} file */
  function restart(file) {
    console.log(`Changed: ${path.relative(process.cwd(), file)}. Restarting.`);
    if (child.exitCode !== null || child.signalCode !== null) {
      child = start();
      return;
    }
    restarting = true;
    child.kill();
  }

  for (const dir of dirs) {
    watch(dir, { recursive: true }, (_event, name) => {
      if (!name) return;
      const file = path.join(dir, name);
      if (!changed(file)) return;
      // Editors and git write several files at once: one restart for all of them.
      clearTimeout(timer);
      timer = setTimeout(() => restart(file), 150);
    });
  }

  for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM'])) {
    process.on(signal, () => {
      child.kill(signal);
      process.exit(0);
    });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv.slice(2));
