import { meta, routes } from "../../lib/meta";
import { MEMORIAL_FAQS } from "../../lib/geo";
import {
  GuideIntro,
  ScrollTable,
  FaqSection,
  RelatedGuides,
} from "../geo-components";

const title = "Paper and Folding for a US Letter Memorial Program";
export const metadata = meta(
  7,
  title,
  "Choose paper weight, test duplex limits, score heavier stock and prepare print shop instructions for a four-page US Letter bifold memorial program.",
);
const answer =
  "A US Letter bifold program can be printed at home or at a print shop. Uncoated matte stock around 120 to 160 gsm is a reasonable choice if your printer supports it, and heavier stock is easier to fold after scoring. Testing one sheet on plain paper first confirms alignment and drying time.";
const steps = [
  "Check the printer's duplex paper weight limit.",
  "Print the calibration test sheet on plain paper first, using the same tray and settings.",
  "Score heavier stock before folding.",
  "Let ink dry before stacking copies.",
  "At a print shop, ask for landscape Letter, duplex with short-edge flip, at 100%, and a center score at 5.5 inches.",
];
export default function Guide() {
  return (
    <article>
      <GuideIntro
        title={title}
        path={routes[7]}
        answer={answer}
        steps={steps}
      />

      <ScrollTable
        caption="Paper and folding instructions"
        headers={["Detail", "Home printing", "Print shop instructions"]}
        rows={[
          [
            "Sheet dimensions",
            "Landscape US Letter (11 x 8.5 in)",
            "Landscape US Letter (792 x 612 pt)",
          ],
          [
            "Folded panel size",
            "5.5 x 8.5 in per page",
            "Center score at 5.5 inches",
          ],
          [
            "Paper choice",
            "Uncoated matte 120 to 160 gsm within duplex limit",
            "Uncoated matte stock suited to short-edge duplex",
          ],
          [
            "Duplex and scale",
            "Short-edge flip at 100%, booklet mode off",
            "Head-to-head duplex, short-edge flip at 100%",
          ],
          [
            "Proofing and handling",
            "Test on plain paper and let ink dry before stacking",
            "Ask for one folded proof before running all copies",
          ],
        ]}
      />
      <FaqSection
        items={[MEMORIAL_FAQS[4], MEMORIAL_FAQS[1], MEMORIAL_FAQS[5]]}
      />
      <RelatedGuides links={["editor", "printing", "examples"]} />
    </article>
  );
}
