export interface JokeResult {
  setup?: string;
  delivery?: string;
  joke?: string;
  category: string;
}

export async function getRandomJoke(
  category?: string
): Promise<{ data?: JokeResult; error?: string }> {
  try {
    const cat = category || "Any";
    const url = `https://v2.jokeapi.dev/joke/${encodeURIComponent(cat)}?blacklistFlags=nsfw,racist,sexist,explicit&type=single,twopart`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) return { error: `Joke API error: ${res.status}` };

    const data = await res.json();
    if (data.error) return { error: data.message || "No joke found." };

    return {
      data: {
        setup: data.setup,
        delivery: data.delivery,
        joke: data.joke,
        category: data.category,
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Joke request timed out." };
    return { error: `Joke fetch failed: ${err.message}` };
  }
}

export function formatJoke(data: {
  data?: JokeResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ Joke: ${data.error}`;
  const j = data.data!;
  if (j.joke) return `😄 **Random Joke** _(${j.category})_\n\n${j.joke}`;
  return `😄 **Random Joke** _(${j.category})_\n\n${j.setup}\n\n_${j.delivery}_`;
}
