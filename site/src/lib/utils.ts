export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return Math.round(bytes / 1024) + " KB";
}

// "v2026.11.11" (the release tag) as the page prints it: "2026.11.11".
export function versionLabel(tag: string): string {
  return tag.replace(/^v/, "");
}
