import { meta, routes } from "../../lib/meta";
import { MEMORIAL_FAQS } from "../../lib/geo";
import {
  GuideIntro,
  ScrollTable,
  FaqSection,
  RelatedGuides,
} from "../geo-components";
import { DownloadButton } from "../controls";
const title =
  "Funeral Program Pages Upside Down After Double-Sided Printing: How to Fix the Fold";
export const metadata = meta(
  6,
  title,
  "Fix upside-down inside pages on a folded US Letter funeral program. Step-by-step short-edge duplex settings for macOS and Windows plus a fold check.",
);
const answer =
  "If pages 2 and 3 are upside down when you open the cover, the duplex setting flipped the sheet on the wrong edge. For a landscape US Letter bifold, print double-sided with short-edge flip, then test again. Checking one plain-paper proof confirms the page order before printing the full set.";
const steps = [
  "Hold the outside upright. Page 4 is on the left and Page 1 is on the right.",
  "Turn the sheet like a book across its short edge. Both TOP marks on the inside should still point up.",
  "With the inside facing you, fold the left panel over the right. Page 1 should face you, with Page 4 on the back.",
  "If the inside is upside down, switch the duplex edge in the printer driver.",
  "Leave booklet mode off, and print at actual size.",
];
export default function Guide() {
  return (
    <article>
      <GuideIntro
        title={title}
        path={routes[6]}
        answer={answer}
        steps={steps}
      />
      <DownloadButton label="Download calibration test sheet PDF" />
      <ScrollTable
        caption="Double-sided printing settings"
        headers={["Setting or system", "Required option", "Notes"]}
        rows={[
          [
            "Paper and orientation",
            "US Letter (11 x 8.5 in), landscape",
            "Matches the 792 x 612 pt PDF sheet",
          ],
          [
            "Scale and layout",
            "Actual size (100%), booklet mode off",
            "One PDF page prints per side",
          ],
          [
            "macOS Preview",
            "Double-Sided: On (Short Edge)",
            "Also shown under Layout as Short-Edge binding",
          ],
          [
            "Windows PDF reader",
            "Print on both sides: Flip on short edge",
            "Some drivers place duplex options in Printer Properties",
          ],
          [
            "Sheet page order",
            "Outside: 4 and 1; Inside: 2 and 3",
            "Already imposed in reading order for folding",
          ],
        ]}
      />
      <FaqSection
        items={[MEMORIAL_FAQS[2], MEMORIAL_FAQS[1], MEMORIAL_FAQS[0]]}
      />
      <RelatedGuides links={["editor", "printing", "paper"]} />
    </article>
  );
}
