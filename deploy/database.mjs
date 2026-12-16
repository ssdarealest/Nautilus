// Pipe a SQLite snapshot to/from the operator. Only restore to a fresh volume.
import {backup, DatabaseSync} from 'node:sqlite'
import {createReadStream, createWriteStream, existsSync, linkSync, mkdtempSync, rmSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {pipeline} from 'node:stream/promises'

const action = process.argv[2]
const path = process.env.SYNC_DB
if (!path || !['backup', 'restore'].includes(action))
  throw Error('Set SYNC_DB and run node deploy/database.mjs backup|restore')
if (action === 'backup' ? process.stdout.isTTY : process.stdin.isTTY)
  throw Error('Use a binary pipe or file redirection without a TTY')
if (action === 'restore' && ['', '-wal', '-shm', '-journal'].some(suffix => existsSync(path + suffix)))
  throw Error('Restore requires a new database path on an unused volume')

process.umask(0o077)
const temp = mkdtempSync(join(dirname(path), '.snapshot-'))
const copy = join(temp, 'snapshot.sqlite')
try {
  if (action === 'backup') {
    const source = new DatabaseSync(path, {readOnly: true})
    try {
      await backup(source, copy)
    } finally {
      source.close()
    }
  } else {
    await pipeline(process.stdin, createWriteStream(copy, {flags: 'wx'}))
  }

  const db = new DatabaseSync(copy)
  try {
    db.exec('PRAGMA trusted_schema=OFF')
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')
      throw Error('SQLite integrity check failed')
    for (const name of ['accounts', 'sessions']) {
      if (!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?").get(name))
        throw Error('Missing Nautilus table ' + name)
    }
    // Keep the exported file self-contained, even when the live server uses WAL.
    db.exec('PRAGMA journal_mode=DELETE')
    if (action === 'restore') db.exec('DELETE FROM sessions')
  } finally {
    db.close()
  }

  if (action === 'backup') await pipeline(createReadStream(copy), process.stdout)
  else linkSync(copy, path) // Atomic. Fails if a database already exists.
} finally {
  rmSync(temp, {recursive: true, force: true})
}
