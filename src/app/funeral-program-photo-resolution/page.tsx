import { meta, routes } from "../../lib/meta";
import { MEMORIAL_FAQS } from "../../lib/geo";
import {
  GuideIntro,
  ScrollTable,
  FaqSection,
  RelatedGuides,
} from "../geo-components";

const title =
  "Choosing a Photo for a Funeral Program: Resolution and Print Checks";
export const metadata = meta(
  5,
  title,
  "Check portrait resolution for a US Letter funeral program. Learn how MemorialCard verifies 300 DPI cover photos in JPEG or PNG before printing.",
);
const answer =
  "A portrait prints clearly when it has enough pixels for the printed size. MemorialCard checks the portrait and shows Print-Ready when it reaches 300 DPI at the cover size, or a note that it may print softly when it is lower. Starting from the largest original JPEG or PNG file helps keep the printed portrait sharp.";
const steps = [
  "Start with the largest original you have, rather than a copy saved from a message or social media.",
  "JPEG and PNG portraits can be used. The editor suggests about 900 x 1125 px.",
  "Read the photo resolution check under Print checks.",
  "If the photo may print softly, replace it with a larger original.",
  "Print one proof and look at the portrait before printing all copies.",
];
export default function Guide() {
  return (
    <article>
      <GuideIntro
        title={title}
        path={routes[5]}
        answer={answer}
        steps={steps}
      />

      <ScrollTable
        caption="Portrait specifications"
        headers={[
          "Check or specification",
          "Value in MemorialCard",
          "What it means for printing",
        ]}
        rows={[
          [
            "Accepted image formats",
            "JPEG or PNG",
            "Both formats are read locally in your browser memory",
          ],
          [
            "Suggested starting size",
            "About 900 x 1125 px",
            "Matches the cover portrait aspect ratio cleanly",
          ],
          [
            "Print-Ready threshold",
            "300 DPI at cover size",
            "Enough pixels for a sharp printed portrait",
          ],
          [
            "Below 300 DPI note",
            "May print softly",
            "Replace with a larger original file if available",
          ],
          [
            "Local privacy handling",
            "Browser memory only",
            "Portrait files are not collected, logged or uploaded",
          ],
        ]}
      />
      <FaqSection
        items={[MEMORIAL_FAQS[3], MEMORIAL_FAQS[0], MEMORIAL_FAQS[5]]}
      />
      <RelatedGuides links={["editor", "printing", "paper"]} />
    </article>
  );
}
