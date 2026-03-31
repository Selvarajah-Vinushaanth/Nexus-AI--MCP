export interface IpInfo {
  ip: string;
  city: string;
  region: string;
  country: string;
  timezone: string;
  isp: string;
  lat: number;
  lon: number;
}

export async function getIpInfo(
  ip?: string
): Promise<{ data?: IpInfo; error?: string }> {
  try {
    const target = ip || "";
    const url = `http://ip-api.com/json/${encodeURIComponent(target)}?fields=status,message,query,city,regionName,country,timezone,isp,lat,lon`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) return { error: `IP API error: ${res.status}` };

    const data = await res.json();
    if (data.status === "fail")
      return { error: data.message || "IP lookup failed." };

    return {
      data: {
        ip: data.query,
        city: data.city,
        region: data.regionName,
        country: data.country,
        timezone: data.timezone,
        isp: data.isp,
        lat: data.lat,
        lon: data.lon,
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "IP lookup timed out." };
    return { error: `IP lookup failed: ${err.message}` };
  }
}

export function formatIpInfo(data: {
  data?: IpInfo;
  error?: string;
}): string {
  if (data.error) return `⚠️ IP Lookup: ${data.error}`;
  const d = data.data!;
  return `🌍 **IP Information**

📍 IP: **${d.ip}**
🏙️ Location: ${d.city}, ${d.region}, ${d.country}
🕐 Timezone: ${d.timezone}
🌐 ISP: ${d.isp}
📌 Coordinates: ${d.lat}, ${d.lon}`;
}
