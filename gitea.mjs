import axios from 'axios'
import { mirror, gh } from './db.mjs'

const giteaClient = axios.create({
  baseURL: "https://git.feederbox.cc/api/v1",
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `token ${process.env.GITEA_TOKEN}`
  }
})

async function paginate(endpoint, params) {
  let results = []
  let page = 1
  let hasMore = true
  while (hasMore) {
    const response = await giteaClient.get(endpoint, {
      params: { ...params, page, limit: 50 }
    })
    results = results.concat(response.data)
    hasMore = response.data.length === 50
    page++
  }
  return results
}

export async function propogateDb() {
  // get organizations
  const orgs = await paginate('/orgs', {})
  for (const org of orgs) {
    const repos = await paginate(`/orgs/${org.name}/repos`)
    for (const repo of repos) {
      // look for mirror repo
      const dbRepo = mirror.lookup(repo.owner.login, repo.name)
      if (!dbRepo) {
        console.log(`Inserting mirror repo: ${repo.owner.login}/${repo.name}`)
        mirror.insert(repo.owner.login, repo.name)
      }
      // check if in github repos
      const ghRepo = gh.lookup(repo.name, repo.owner.login)
      if (ghRepo && !ghRepo.is_mirror) {
        console.log(`Updating gh repo to mirror: ${repo.owner.login}/${repo.name}`)
        gh.update(ghRepo.id, true, ghRepo.ignore)
      }
    }
  }
  // get uesrs
  const users = ["feederbox826"]
  for (const user of users) {
    const repos = await paginate(`/users/${user}/repos`)
    for (const repo of repos) {
      // look for mirror repo
      const dbRepo = mirror.lookup(repo.owner.login, repo.name)
      if (!dbRepo) {
        console.log(`Inserting mirror repo: ${repo.owner.login}/${repo.name}`)
        mirror.insert(repo.owner.login, repo.name)
      }
      // check if in github repos
      const ghRepo = gh.lookup(repo.name, repo.owner.login)
      if (ghRepo && !ghRepo.is_mirror) {
        console.log(`Updating gh repo to mirror: ${repo.owner.login}/${repo.name}`)
        gh.update(ghRepo.id, true, ghRepo.ignore)
      }
    }
  }
}