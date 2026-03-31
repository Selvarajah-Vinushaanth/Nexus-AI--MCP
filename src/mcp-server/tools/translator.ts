export interface TranslationResult {
  text: string;
  translatedText: string;
  from: string;
  to: string;
}

export async function translateText(
  text: string,
  from: string = "en",
  to: string = "es"
): Promise<{ data?: TranslationResult; error?: string }> {
  // Try Lingva Translate first (libre Google Translate frontend)
  try {
    const lingvaUrl = `https://lingva.ml/api/v1/${encodeURIComponent(from)}/${encodeURIComponent(to)}/${encodeURIComponent(text)}`;
    const lingvaRes = await fetch(lingvaUrl, { signal: AbortSignal.timeout(8000) });
    if (lingvaRes.ok) {
      const lingvaData = await lingvaRes.json();
      if (lingvaData.translation) {
        return {
          data: { text, translatedText: lingvaData.translation, from, to },
        };
      }
    }
  } catch {
    // Fall through to MyMemory
  }

  // Fallback: MyMemory API
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) return { error: `Translation API error: ${res.status}` };

    const data = await res.json();

    if (data.responseStatus === 403) {
      return { error: "Translation limit reached. Try again later." };
    }

    if (!data.responseData?.translatedText) {
      return { error: data.responseDetails || "Translation failed." };
    }

    return {
      data: {
        text,
        translatedText: data.responseData.translatedText,
        from,
        to,
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Translation timed out." };
    return { error: `Translation failed: ${err.message}` };
  }
}

const LANG_NAMES: Record<string, string> = {
  en: "English", es: "Spanish", fr: "French", de: "German", it: "Italian",
  pt: "Portuguese", ja: "Japanese", ko: "Korean", zh: "Chinese", ar: "Arabic",
  hi: "Hindi", ta: "Tamil", si: "Sinhala", ru: "Russian", nl: "Dutch",
  sv: "Swedish", pl: "Polish", tr: "Turkish", th: "Thai", vi: "Vietnamese",
  id: "Indonesian", ms: "Malay", bn: "Bengali", te: "Telugu", ml: "Malayalam",
  ur: "Urdu", fa: "Persian", he: "Hebrew", el: "Greek", cs: "Czech",
  ro: "Romanian", hu: "Hungarian", uk: "Ukrainian", da: "Danish", fi: "Finnish",
  no: "Norwegian", bg: "Bulgarian", hr: "Croatian", sk: "Slovak", lt: "Lithuanian",
};

export function formatTranslation(data: {
  data?: TranslationResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ Translation: ${data.error}`;
  const d = data.data!;
  const fromName = LANG_NAMES[d.from] || d.from;
  const toName = LANG_NAMES[d.to] || d.to;
  return `🌐 **Translation** (${fromName} → ${toName})

📝 Original: ${d.text}
✅ Translated: **${d.translatedText}**`;
}
