import 'dotenv/config'
// imports
import { setup, gh, mirror, close } from './db.mjs'
import { getCommitCount, paginateSearch, searchPage } from './github.mjs'
import { propogateDb } from './gitea.mjs'

async function parseRepo(ghrepo) {
  const id = ghrepo.id
  const name = ghrepo.name
  const owner = ghrepo.owner.login
  // skip if fork
  if (ghrepo.fork) {
    console.log(`Repo ${owner}/${name} is a fork. Ignoring.`)
    return
  }
  // skip if size 0
  if (ghrepo.size === 0) {
    // console.log(`Repo ${owner}/${name} is size 0. Ignoring.`)
    return
  }
  // check if exists in database
  const dbRepo = gh.lookup(name, owner)
  if (dbRepo) {
    // check for ignore or mirrored
    if (dbRepo.ignore || dbRepo.is_mirror) return
    // check if mirrored
    const mirrorRepo = mirror.lookup(name, owner)
    if (mirrorRepo) {
      console.log(`Repo ${owner}/${name} is mirrored. Updating database.`)
      // update db
      gh.update(id, true, false)
    }
    // check if description exists
    if (!dbRepo.description || (dbRepo.description.length === 0 && ghrepo.description && ghrepo.description.length > 0)) {
      console.log(`Updating description for repo ${owner}/${name}`)
      gh.add_description(id, ghrepo.description || 'NULL')
    }
    // check if only one commit
    if (!dbRepo.commits || dbRepo.commits === 0) {
      const commitCount = await getCommitCount(owner, name)
      gh.set_commits(id, commitCount)
      if (commitCount == 1) {
        console.log(`Repo ${owner}/${name} has only 1 commit.`)
      }
    }
  }
  // add to db
  else {
    // look up mirror
    const mirrorRepo = mirror.lookup(name, owner)
    const is_mirror = mirrorRepo ? true : false
    console.log(`Inserting repo ${owner}/${name} into database. Mirror: ${is_mirror}`)
    // check for id collision
    const idCollision = gh.lookup_id(id)
    if (idCollision) {
      console.log(`ID collision for repo ${owner}/${name} with ID ${id}`)
      console.log(`Existing repo: ${idCollision.owner}/${idCollision.name}`)
      gh.replace_name(id, owner, name)
    } else {
      gh.insert(id, name, owner, ghrepo.description, is_mirror, false)
    }
  }
}

async function iterateRepos(repos) {
  for (const repo of repos) {
    await parseRepo(repo)
  }
}

// setup
await setup()
await propogateDb()
console.log("Finished propogating mirror db")
// start paginating searches
const stashapp = await paginateSearch(`stashapp`)
console.log(`Found ${stashapp.length} repos for stashapp`)
await iterateRepos(stashapp)
// do stashdb search
const stashdb = await paginateSearch(`stashdb`)
console.log(`Found ${stashdb.length} repos for stashdb`)
await iterateRepos(stashdb)
// do licence string search
const licence = await paginateSearch(`https://github.com/stashapp/CommunityScripts/blob/main/LICENSE`)
console.log(`Found ${licence.length} repos for licence string`)
await iterateRepos(licence)
// do stash plugin search
const plugins = await paginateSearch(`stash-plugin`)
console.log(`Found ${plugins.length} repos for stash-plugin`)
await iterateRepos(plugins)
// const stash = await paginateSearch(`stash created:2019-01..2019-12`)
// dont iterate on stash, paginate manually
const query = `stash created:>2026-01`
for (let page = 1; page <=10; page++) {
  const repos = await searchPage(page, query)
  console.log(`Page ${page}: ${repos.data.items.length} repos`)
  await iterateRepos(repos.data.items)
  if (repos.data.items.length < 100) break
}

console.log('Done!')
close()