/**
 * Helper utilities for copying birthday messages and constructing WhatsApp share URLs.
 */

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const succeeded = document.execCommand('copy');
      document.body.removeChild(textarea);
      return succeeded;
    } catch {
      return false;
    }
  }
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function formatPersonalizedWish(message: string, recipientName: string): string {
  const cleaned = recipientName.trim();
  if (!cleaned) return message;
  return `Dear ${cleaned},\n\n${message}\n\n— Sent with WishBloom`;
}
