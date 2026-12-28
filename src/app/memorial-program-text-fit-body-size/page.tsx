import { meta, routes } from "../../lib/meta";
import {
  GuideIntro,
  ScrollTable,
  FaqSection,
  RelatedGuides,
} from "../geo-components";

const title =
  "Memorial Program Body Text Size (10, 9.5, and 9 pt) and Page Fit Checks";
export const metadata = meta(
  9,
  title,
  "Compare 10, 9.5 and 9 pt body text in MemorialCard. Read Print checks for Pages 2 to 4 and adjust text that exceeds the available lines.",
);
const answer =
  "MemorialCard uses 10 pt, 9.5 pt, or 9 pt body text with 1.5x line spacing on Pages 2, 3, and 4. Each measures 5.5 by 8.5 inches with 0.5-inch margins. Print checks shows “Body text Pages 2 to 4 fit” when all panels fit. Otherwise, it reports exact overflow line counts and suggested word trims.";
const steps = [
  "Start with 10 pt under Body text in the editor.",
  "Review Page 2 (Order of service), Page 3 (Obituary) and Page 4 (Acknowledgements, poem and reception).",
  "Look for “Body text Pages 2 to 4 fit” under Print checks. If a page runs over, note its page number and excess line count.",
  "When Print checks recommends 9.5 pt or 9 pt, try that size and review all three panels again.",
  "Trim excess words or remove blank lines on any page that still runs over. Keep the front cover service details to two lines.",
];
const faqs = [
  {
    question: "Can I change the body text size on Page 3 alone?",
    answer:
      "No. One size applies to Pages 2, 3 and 4. To keep the other pages at 10 pt, shorten the obituary on Page 3.",
  },
  {
    question: "How much space is there between lines at each size?",
    answer:
      "The distance between baselines is 15 pt at 10 pt, 14.25 pt at 9.5 pt and 13.5 pt at 9 pt.",
  },
  {
    question: "Is the suggested number of words to trim exact?",
    answer:
      "No. Print checks counts words on the excess lines. Line breaks can change as you edit, so check the page again after trimming.",
  },
];

export default function Guide() {
  return (
    <article>
      <GuideIntro title={title} path={routes[9]} answer={answer} steps={steps}>
        <p>For print layout and typography verification only.</p>
      </GuideIntro>
      <ScrollTable
        caption="How to adjust text that runs over"
        headers={[
          "Print checks message or issue",
          "Layout cause",
          "Practical fix",
        ]}
        rows={[
          [
            "Page 2 runs over at 10 pt",
            "Long service entries wrap onto extra lines.",
            "Shorten the longest entries or try the smaller size suggested by Print checks.",
          ],
          [
            "Page 3 runs over at 10 pt",
            "The obituary uses more lines than the panel holds.",
            "Remove extra paragraph breaks or try 9.5 pt or 9 pt if recommended.",
          ],
          [
            "Page 4 overflows with acknowledgements, poem and reception",
            "All three sections share one panel, with space reserved for dividers.",
            "Remove blank lines between entries or shorten the acknowledgements.",
          ],
          [
            "Overflow remains at 9 pt",
            "The text exceeds the panel at the smallest body size.",
            "Use the suggested word count as a starting point for trimming, then check again.",
          ],
          [
            "Only two lines fit on the front cover. Please shorten the service details.",
            "The cover service field contains more than two lines.",
            "Keep the date and location within two lines. Body text size only affects Pages 2 to 4.",
          ],
        ]}
      />
      <FaqSection items={faqs} />
      <p className="editor-entry">
        <a href="/">Open the editor</a> and select <strong>Load sample</strong>{" "}
        to preview body text sizes and Print checks locally in your browser.
      </p>
      <RelatedGuides links={["examples", "printing", "photo", "calibration"]} />
    </article>
  );
}
