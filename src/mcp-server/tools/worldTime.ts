export interface TimezoneResult {
  timezone: string;
  datetime: string;
  date: string;
  time: string;
  dayOfWeek: string;
  utcOffset: string;
}

export async function getWorldTime(
  timezone?: string
): Promise<{ data?: TimezoneResult; error?: string }> {
  try {
    const tz = timezone || "UTC";
    const url = `https://timeapi.io/api/time/current/zone?timeZone=${encodeURIComponent(tz)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) {
      if (res.status === 404 || res.status === 400) {
        return { error: `Timezone "${tz}" not found. Use format like "America/New_York" or "Asia/Tokyo".` };
      }
      return { error: `Time API error: ${res.status}` };
    }

    const data = await res.json();

    return {
      data: {
        timezone: data.timeZone,
        datetime: data.dateTime,
        date: `${data.month}/${data.day}/${data.year}`,
        time: data.time,
        dayOfWeek: data.dayOfWeek,
        utcOffset: data.dstActive ? "DST active" : "Standard time",
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Time lookup timed out." };
    return { error: `Time lookup failed: ${err.message}` };
  }
}

export function formatWorldTime(data: {
  data?: TimezoneResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ World Time: ${data.error}`;
  const d = data.data!;
  return `🕐 **Time in ${d.timezone}**

📅 Date: **${d.dayOfWeek}, ${d.date}**
⏰ Time: **${d.time}**
🌐 UTC Offset: ${d.utcOffset}`;
}
