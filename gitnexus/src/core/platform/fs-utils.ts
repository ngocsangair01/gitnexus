import fs from 'fs/promises';

/**
 * Error codes that indicate a transient file-lock on Windows.
 * The same set used by `retryRename` in `group/bridge-db.ts`.
 */
const RETRY_CODES = new Set(['EBUSY', 'EPERM', 'EACCES']);

/**
 * Remove a file or directory, retrying on transient Windows file-lock errors
 * (EBUSY / EPERM / EACCES) with exponential backoff.
 *
 * ENOENT is always swallowed (file already gone).
 */
export async function retryRemove(
  target: string,
  opts?: { attempts?: number; recursive?: boolean },
): Promise<void> {
  const { attempts = 3, recursive = true } = opts ?? {};
  for (let i = 1; i <= attempts; i++) {
    try {
      await fs.rm(target, { recursive, force: true });
      return;
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') return;
      if (!code || !RETRY_CODES.has(code) || i === attempts) throw err;
      await new Promise((r) => setTimeout(r, 100 * Math.pow(2, i - 1)));
    }
  }
}
