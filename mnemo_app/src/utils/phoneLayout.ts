// Preserve the existing 600-point portrait boundary. Include short landscape
// windows while keeping standard tablet and desktop layouts at their normal sizes.
export function isPhoneLayout({ width, height }: { width: number; height: number }) {
  return width < 600 || (width < 960 && height <= 480);
}
