import { Octokit } from "@octokit/core";
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN })

export async function searchPage(page = 1, query) {
  const repos = await octokit.request('GET /search/repositories', {
    q: query,
    per_page: 100,
    sort: 'updated',
    order: "desc",
    page,
    headers: {
      'X-GitHub-Api-Version': '2022-11-28'
    }
  })
  return repos
}

export async function paginateSearch(query) {
  let results = []
  let page = 1
  let hasMore = true
  while (hasMore) {
    const response = await searchPage(page, query)
    results = results.concat(response.data.items)
    hasMore = response.data.items.length === 100
    page++
  }
  return results
}

export async function getRepo(owner, repo) {
  const response = await octokit.request('GET /repos/{owner}/{repo}', {
    owner,
    repo,
    headers: {
      'X-GitHub-Api-Version': '2022-11-28'
    }
  })
  return response.data
}

export async function getCommitCount(owner, repo) {
  const response = await octokit.request('GET /repos/{owner}/{repo}/commits', {
    owner,
    repo,
    per_page: 10,
    headers: {
      'X-GitHub-Api-Version': '2022-11-28'
    }
  })
  return response.data.length
}