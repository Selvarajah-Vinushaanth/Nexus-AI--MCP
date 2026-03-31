export interface ExchangeResult {
  from: string;
  to: string;
  rate: number;
  amount: number;
  result: number;
  lastUpdate: string;
}

export async function getExchangeRate(
  from: string,
  to: string,
  amount = 1
): Promise<{ data?: ExchangeResult; error?: string }> {
  const fromCode = from.toUpperCase();
  const toCode = to.toUpperCase();

  try {
    const url = `https://open.er-api.com/v6/latest/${fromCode}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!res.ok) return { error: `Exchange rate API error: ${res.status}` };

    const data = await res.json();
    if (data.result !== "success")
      return { error: `Could not get exchange rate for ${fromCode}.` };

    const rate = data.rates?.[toCode];
    if (!rate) return { error: `Currency "${toCode}" not found.` };

    return {
      data: {
        from: fromCode,
        to: toCode,
        rate,
        amount,
        result: Math.round(amount * rate * 100) / 100,
        lastUpdate: data.time_last_update_utc || "",
      },
    };
  } catch (err: any) {
    if (err.name === "TimeoutError")
      return { error: "Exchange rate request timed out." };
    return { error: `Exchange rate fetch failed: ${err.message}` };
  }
}

export function formatExchangeRate(data: {
  data?: ExchangeResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ Exchange Rate: ${data.error}`;
  const d = data.data!;
  return `💱 **Currency Exchange**

**${d.amount} ${d.from} = ${d.result} ${d.to}**

Rate: 1 ${d.from} = ${d.rate} ${d.to}
Last updated: ${d.lastUpdate}`;
}
