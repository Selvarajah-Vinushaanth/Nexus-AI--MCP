export interface GitHubUser {
  login: string;
  name: string;
  bio: string;
  publicRepos: number;
  followers: number;
  following: number;
  location: string;
  url: string;
  avatar: string;
}

export interface GitHubRepo {
  name: string;
  fullName: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  url: string;
}

export async function githubLookup(
  username?: string,
  repo?: string
): Promise<{ user?: GitHubUser; repo?: GitHubRepo; error?: string }> {
  const headers = {
    "User-Agent": "NexusAI/2.0",
    Accept: "application/vnd.github.v3+json",
  };

  try {
    if (username && repo) {
      const res = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`,
        { headers, signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok)
        return { error: `Repository "${username}/${repo}" not found.` };
      const d = await res.json();
      return {
        repo: {
          name: d.name,
          fullName: d.full_name,
          description: d.description || "",
          stars: d.stargazers_count,
          forks: d.forks_count,
          language: d.language || "Unknown",
          url: d.html_url,
        },
      };
    }

    if (username) {
      const res = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}`,
        { headers, signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok)
        return { error: `GitHub user "${username}" not found.` };
      const d = await res.json();
      return {
        user: {
          login: d.login,
          name: d.name || d.login,
          bio: d.bio || "",
          publicRepos: d.public_repos,
          followers: d.followers,
          following: d.following,
          location: d.location || "Not specified",
          url: d.html_url,
          avatar: d.avatar_url,
        },
      };
    }

    return { error: "Please provide a GitHub username or repository." };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "GitHub request timed out." };
    return { error: `GitHub fetch failed: ${err.message}` };
  }
}

export function formatGitHub(data: {
  user?: GitHubUser;
  repo?: GitHubRepo;
  error?: string;
}): string {
  if (data.error) return `⚠️ GitHub: ${data.error}`;

  if (data.repo) {
    const r = data.repo;
    return `🐙 **${r.fullName}**

${r.description}

⭐ Stars: ${r.stars} · 🍴 Forks: ${r.forks} · 💻 Language: ${r.language}
[View Repository](${r.url})`;
  }

  const u = data.user!;
  return `🐙 **${u.name}** (@${u.login})

${u.bio}

📦 Repos: ${u.publicRepos} · 👥 Followers: ${u.followers} · Following: ${u.following}
📍 ${u.location}
[View Profile](${u.url})`;
}
