import Database from 'better-sqlite3';
const db = new Database('./repos.db')

export async function setup() {
  db.pragma('journal_mode = WAL');
  db.prepare(`
    CREATE TABLE IF NOT EXISTS gh_repos (
      id INTEGER PRIMARY KEY,
      owner TEXT,
      name TEXT,
      is_mirror BOOLEAN,
      ignore BOOLEAN,
      description TEXT,
      commits INTEGER
    );
  `).run()
  db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_name_owner ON gh_repos (name, owner);
  `).run()
  db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_mirror ON gh_repos (is_mirror);
  `).run()
  db.prepare(`
    CREATE TABLE IF NOT EXISTS mirror_repos (
      owner TEXT,
      name TEXT
    );
  `).run()
  db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_mirror_name_owner ON mirror_repos (name, owner);
  `)
}

export const gh = {
  get_all: () => db.prepare('SELECT * FROM gh_repos WHERE checked = 0 ORDER BY id').all(),
  lookup_id: (id) => db.prepare('SELECT * FROM gh_repos WHERE id = ?').get(id),
  lookup: (name, owner) => db.prepare('SELECT * FROM gh_repos WHERE name = ? AND owner = ?').get(name, owner),
  insert: (id, name, owner, description, is_mirror = false, ignore = false, commits = 0) => db.prepare('INSERT INTO gh_repos (id, name, owner, description, is_mirror, ignore, commits) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, name, owner, description, Number(is_mirror), Number(ignore), commits),
  update: (id, is_mirror, ignore) => db.prepare('UPDATE gh_repos SET is_mirror = ?, ignore = ? WHERE id = ?').run(Number(is_mirror), Number(ignore), id),
  set_commits: (id, commits) => db.prepare('UPDATE gh_repos SET commits = ? WHERE id = ?').run(commits, id),
  add_description: (id, description) => db.prepare('UPDATE gh_repos SET description = ? WHERE id = ?').run(description, id),
  delete: (id) => db.prepare('DELETE FROM gh_repos WHERE id = ?').run(id),
  checked: (id) => db.prepare('UPDATE gh_repos SET checked = 1 WHERE id = ?').run(id),
  replace_name: (id, owner, name) => db.prepare('UPDATE gh_repos SET name = ?, owner = ? WHERE id = ?').run(name, owner, id)
}

export const mirror = {
  lookup: (name, owner) => db.prepare('SELECT * FROM mirror_repos WHERE name = ? AND owner = ?').get(name, owner),
  insert: (name, owner) => db.prepare('INSERT INTO mirror_repos (name, owner) VALUES (?, ?)').run(name, owner)
}

export const close = () => db.close()