export interface DictEntry {
  word: string;
  phonetic: string;
  meanings: { partOfSpeech: string; definitions: string[] }[];
}

export async function defineWord(
  word: string
): Promise<{ data?: DictEntry; error?: string }> {
  try {
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) return { error: `No definition found for "${word}".` };

    const arr = await res.json();
    const entry = arr[0];
    return {
      data: {
        word: entry.word,
        phonetic: entry.phonetic || entry.phonetics?.[0]?.text || "",
        meanings: (entry.meanings || []).slice(0, 3).map((m: any) => ({
          partOfSpeech: m.partOfSpeech,
          definitions: m.definitions
            .slice(0, 3)
            .map((d: any) => d.definition),
        })),
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Dictionary request timed out." };
    return { error: `Dictionary fetch failed: ${err.message}` };
  }
}

export function formatDictionary(data: {
  data?: DictEntry;
  error?: string;
}): string {
  if (data.error) return `⚠️ Dictionary: ${data.error}`;
  const d = data.data!;
  let text = `📖 **${d.word}**${d.phonetic ? ` — _${d.phonetic}_` : ""}\n\n`;
  d.meanings.forEach((m) => {
    text += `**${m.partOfSpeech}**\n`;
    m.definitions.forEach((def, i) => {
      text += `${i + 1}. ${def}\n`;
    });
    text += "\n";
  });
  return text.trim();
}
