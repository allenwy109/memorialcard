import { meta, routes } from "../../lib/meta";
import { DownloadButton } from "../controls";
import {
  GuideIntro,
  ScrollTable,
  FaqSection,
  RelatedGuides,
} from "../geo-components";

const title = "How to Use the Memorial Program Calibration Test Sheet";
export const metadata = meta(
  8,
  title,
  "Print calibration.pdf on plain US Letter paper to check duplex orientation, margins, page order and the center fold before printing a memorial program.",
);
const answer =
  "The free two-sided US Letter calibration test sheet (calibration.pdf) prints OUTSIDE (Page 4 Back Cover, Page 1 Front Cover) and INSIDE (Page 2 Inside Left, Page 3 Inside Right). Use the TOP labels and center fold line to verify short-edge duplex flip and margins on plain paper before printing all copies.";
const steps = [
  "Download calibration.pdf and open it in your PDF viewer.",
  "Print on plain landscape US Letter at Actual size (100%). Choose double-sided printing with short-edge flip, one PDF page per side and booklet mode off.",
  "Hold OUTSIDE upright and turn the sheet across the short edge. Both TOP marks on INSIDE should point up. Check that the margins are even.",
  "With INSIDE facing you, fold the left panel over the right along the dotted center line at 5.5 inches. Page 1 should face you.",
  "If using a print shop, bring the folded proof to show the page order and fold direction.",
];
const faqs = [
  {
    question: "Does calibration.pdf include my program text or portrait?",
    answer:
      "No. The test sheet uses panel labels, printing instructions and a fold checklist.",
  },
  {
    question: "Where should the dotted line fall on US Letter paper?",
    answer:
      "The line should be 5.5 inches from either short edge, dividing the sheet into two equal panels.",
  },
  {
    question: "How do I check page order after folding the test sheet?",
    answer:
      "Page 1 should be on the front and Page 4 on the back. Open the cover to see Page 2 on the left and Page 3 on the right, both upright.",
  },
];

export default function Guide() {
  return (
    <article>
      <GuideIntro title={title} path={routes[8]} answer={answer} steps={steps}>
        <p>For print layout and folding verification only.</p>
        <DownloadButton label="Download free calibration test sheet PDF" />
      </GuideIntro>
      <ScrollTable
        caption="How to read the printed test sheet"
        headers={[
          "Test sheet result",
          "Printer or driver cause",
          "Adjustment before printing",
        ]}
        rows={[
          [
            "Inside TOP labels point down",
            "The driver flipped the sheet on the long edge.",
            "Select Short-Edge Flip and print another test.",
          ],
          [
            "Dotted fold line is off center or borders are clipped",
            "Scaling or Fit to page can change the printed layout.",
            "Select US Letter and Actual size (100%). Check the printable margins.",
          ],
          [
            "Four miniature pages appear on one side",
            "Booklet mode or 2-up printing reduced both PDF pages.",
            "Turn booklet mode off and select one PDF page per side.",
          ],
          [
            "The two sides print on separate sheets",
            "Single-sided printing is selected.",
            "Enable duplex printing with short-edge flip.",
          ],
          [
            "Cardstock jams or curls",
            "The stock may exceed the duplex weight limit.",
            "Check the printer manual for the duplex weight limit. Use stock within that limit and print duplex with short-edge flip, or ask a print shop to handle duplex printing.",
          ],
        ]}
      />
      <FaqSection items={faqs} />
      <p className="editor-entry">
        <a href="/">Open the editor</a> and select <strong>Load sample</strong>{" "}
        to check a sample program, or edit your own program.
      </p>
      <RelatedGuides links={["printing", "duplex", "paper", "textFit"]} />
    </article>
  );
}
