export interface CalculationResult {
  expression: string;
  result: number;
}

export function calculate(
  expression: string
): { data?: CalculationResult; error?: string } {
  try {
    if (!expression?.trim()) {
      return { error: "No expression provided." };
    }

    let expr = expression
      .trim()
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/\^/g, "**");

    // Replace known math function names with Math. equivalents
    const replacements: [RegExp, string][] = [
      [/\bsqrt\s*\(/gi, "Math.sqrt("],
      [/\bsin\s*\(/gi, "Math.sin("],
      [/\bcos\s*\(/gi, "Math.cos("],
      [/\btan\s*\(/gi, "Math.tan("],
      [/\blog10\s*\(/gi, "Math.log10("],
      [/\blog\s*\(/gi, "Math.log10("],
      [/\bln\s*\(/gi, "Math.log("],
      [/\babs\s*\(/gi, "Math.abs("],
      [/\bceil\s*\(/gi, "Math.ceil("],
      [/\bfloor\s*\(/gi, "Math.floor("],
      [/\bround\s*\(/gi, "Math.round("],
      [/\bpow\s*\(/gi, "Math.pow("],
      [/\bmin\s*\(/gi, "Math.min("],
      [/\bmax\s*\(/gi, "Math.max("],
      [/\bpi\b/gi, "Math.PI"],
    ];

    for (const [pattern, replacement] of replacements) {
      expr = expr.replace(pattern, replacement);
    }

    // SECURITY: Strip known Math.xxx references, then verify remainder
    // contains ONLY safe math characters (digits, operators, parens, etc.)
    const stripped = expr.replace(
      /Math\.(sqrt|sin|cos|tan|log10|log|abs|ceil|floor|round|pow|min|max|PI|E)/g,
      ""
    );
    if (!/^[0-9+\-*/().,%\se\s]*$/.test(stripped)) {
      return { error: "Invalid math expression." };
    }

    // Evaluate with only Math in scope
    const fn = new Function("Math", `"use strict"; return (${expr});`);
    const result = fn(Math);

    if (typeof result !== "number" || !isFinite(result)) {
      return { error: "Result is not a valid number (Infinity or NaN)." };
    }

    return {
      data: {
        expression,
        result: Number.isInteger(result)
          ? result
          : parseFloat(result.toFixed(10)),
      },
    };
  } catch (err: any) {
    return { error: `Calculation error: ${err.message}` };
  }
}

export function formatCalculation(data: {
  data?: CalculationResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ Calculator: ${data.error}`;
  const d = data.data!;
  return `🧮 **Calculator**

📊 Expression: \`${d.expression}\`
✅ Result: **${d.result}**`;
}
