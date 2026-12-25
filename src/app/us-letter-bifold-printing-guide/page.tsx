import { meta } from "../../lib/meta";
import { DownloadButton } from "../controls";
export const metadata = meta(
  1,
  "US Letter Bifold Printing Guide",
  "Set up short-edge duplex printing on Windows or macOS and verify the fold with a free two-sided US Letter calibration PDF.",
);
export default function Guide() {
  return (
    <article>
      <h1>Printing a US Letter bifold</h1>
      <p>
        One landscape sheet makes four pages, each 5.5 by 8.5 inches. Run a test
        on plain paper first. Use the same tray and printer settings for your
        program.
      </p>
      <DownloadButton />
      <section className="card">
        <div className="diagram">
          <div>
            Outside
            <span>
              <b>4 · Back</b>
              <b>1 · Front</b>
            </span>
          </div>
          <div>
            Inside
            <span>
              <b>2 · Left</b>
              <b>3 · Right</b>
            </span>
          </div>
        </div>
        <p>
          The PDF already places the pages in reading order for folding. Print
          one PDF page per side. Leave booklet mode off.
        </p>
      </section>
      <section className="card">
        <h2>Choose short-edge flip</h2>
        <p>
          Set the paper to US Letter (11 x 8.5 inches), orientation to landscape
          and scale to actual size (100%). Print both pages double-sided.
        </p>
        <h3>macOS</h3>
        <p>
          In Preview, choose File &gt; Print. Expand the print options. Under
          Double-Sided, select On (Short Edge), or look under Layout for
          Short-Edge binding.
        </p>
        <h3>Windows</h3>
        <p>
          In your PDF reader, open Print and select Print on both sides, then
          Flip on short edge. Some drivers put duplex options in Printer
          Properties.
        </p>
        <h3>At a print shop</h3>
        <p>
          Ask for a single proof printed head-to-head on landscape Letter,
          duplex with short-edge flip, at 100%. Request a center score at 5.5
          inches. Bring the folded test sheet to show the intended orientation.
        </p>
      </section>
      <section className="card">
        <h2>Check the fold</h2>
        <ol>
          <li>
            Hold the outside upright. Turn the sheet like a book across its
            short edge. Both TOP marks on the inside should still point up.
          </li>
          <li>
            With the inside facing you, fold the left panel over the right. Page
            1 should face you, with Page 4 on the back.
          </li>
          <li>
            Open the cover. If Pages 2 and 3 are upside down, switch the duplex
            edge in the driver and test again. If a border is clipped, check
            paper size and printable margins.
          </li>
        </ol>
        <h3>Choosing paper</h3>
        <p>
          Try uncoated matte stock around 120 to 160 gsm if your printer
          supports it. Check the duplex weight limit separately. Score heavier
          stock before folding and let ink dry before stacking.
        </p>
      </section>
      <a className="primary" href="/">
        Open the editor
      </a>
    </article>
  );
}
