"use client";
import { hqEvent } from "./HqControls";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Download, Copy, Printer } from "lucide-react";
import { navRoutes } from "../lib/meta";
export function Navigation() {
  const current = usePathname();
  return (
    <nav>
      {navRoutes.map((url, i) => (
        <a
          key={url}
          href={url}
          aria-current={current === url ? "page" : undefined}
        >
          {["Editor", "Printing guide", "Examples", "Pricing", "Privacy"][i]}
        </a>
      ))}
    </nav>
  );
}
export function DownloadButton({
  generate,
  label,
}: {
  label?: string;
  generate?: () => Promise<Uint8Array>;
}) {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const bytes = generate
        ? await generate()
        : await (await import("../lib/pdf")).generateCalibrationTestPdf();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }),
      );
      a.download = generate ? "memorial-program.pdf" : "calibration.pdf";
      a.click();
      if (generate) hqEvent("export");
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Please try downloading again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      className={generate ? "primary" : "secondary"}
      disabled={busy}
      onClick={download}
    >
      {generate ? <Download /> : <Printer />}
      {busy
        ? "Preparing PDF..."
        : (label ??
          (generate
            ? "Download program PDF"
            : "Download free calibration test sheet PDF"))}
    </button>
  );
}
export function CopyButton({ value }: { value: string }) {
  const [label, set] = useState("Copy");
  return (
    <button
      className="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
        } catch {
          set("Select text to copy");
        }
        setTimeout(() => set("Copy"), 2000);
      }}
    >
      <Copy />
      {label}
    </button>
  );
}
