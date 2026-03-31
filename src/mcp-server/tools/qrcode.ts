export interface QRCodeResult {
  text: string;
  imageUrl: string;
  size: number;
}

export function generateQRCode(
  text: string,
  size: number = 300
): { data?: QRCodeResult; error?: string } {
  if (!text?.trim()) {
    return { error: "No text provided for QR code." };
  }

  if (text.length > 2000) {
    return { error: "Text too long for QR code (max 2000 characters)." };
  }

  // Use goqr.me — free, no API key, direct image URL
  const imageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(text)}`;

  return {
    data: {
      text,
      imageUrl,
      size,
    },
  };
}

export function formatQRCode(data: {
  data?: QRCodeResult;
  error?: string;
}): string {
  if (data.error) return `⚠️ QR Code: ${data.error}`;
  const d = data.data!;
  return `📱 **QR Code Generated**

📝 Content: ${d.text.length > 80 ? d.text.slice(0, 80) + "..." : d.text}
📐 Size: ${d.size}x${d.size}px

![QR Code](${d.imageUrl})

🔗 [Direct link to QR image](${d.imageUrl})`;
}
