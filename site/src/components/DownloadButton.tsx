import { formatBytes } from "../lib/utils";
import { primary, release } from "../lib/release";

// The main action. It fetches the installer when the release has one, else the zip. "ink" is the black button
// on the page ground; "inverted" is the one inside the inverted download block (yellow in light mode, where the
// block is black; black in dark mode, where the block is light).
export function DownloadButton({ tone = "ink", className = "" }: { tone?: "ink" | "inverted"; className?: string }) {
  const look =
    tone === "ink"
      ? "min-h-12 bg-ink px-[22px] text-ground hover:bg-accent hover:text-on-accent"
      : "min-h-14 border-2 border-inv-action bg-inv-action px-7 text-[19px] text-on-inv-action hover:border-inv-ink hover:bg-inv hover:text-inv-ink";
  return (
    <a
      href={primary.url}
      download
      data-primary-action
      className={`inline-flex items-center justify-center rounded-sm font-semibold active:scale-[0.97] ${look} ${className}`}
    >
      Download for Windows
      <span className="sr-only">
        , {release.setup ? "installer" : "zip file"}, {formatBytes(primary.size)}
      </span>
    </a>
  );
}

// The secondary option once there is an installer: the same two exes in a zip, for people who don't install
// software. Renders nothing when the zip is already the main button.
export function PortableZipLink({ className = "" }: { className?: string }) {
  if (!release.setup) return null;
  return (
    <a href={release.url} download className={`inline-flex min-h-6 items-center text-[15px] underline hover:decoration-2 ${className}`}>
      Portable zip, {formatBytes(release.size)}
    </a>
  );
}
