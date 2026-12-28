import { base, routes } from "./meta";

export const homeDescription =
  "Create a four-page US Letter bifold memorial program. Edit a sample, check print quality and download a double-sided PDF privately in your browser.";
export const homeSteps = [
  "Choose a template or start with a blank program.",
  "Add the portrait, service details, order of service, obituary and acknowledgements.",
  "Review both sides and read the photo and text checks under Print checks. Download the program PDF before leaving the editor.",
  "Print a proof on landscape US Letter at actual size, double-sided with short-edge flip and booklet mode off. Fold it and check the page order.",
];
export const foldSteps = [
  "Hold the outside upright. Turn the sheet like a book across its short edge. Both TOP marks on the inside should still point up.",
  "With the inside facing you, fold the left panel over the right. Page 1 should face you, with Page 4 on the back.",
  "Open the cover. If Pages 2 and 3 are upside down, switch the duplex edge in the driver and test again. If a border is clipped, check paper size and printable margins.",
];
export type FaqItem = { question: string; answer: string };
export const MEMORIAL_FAQS: readonly FaqItem[] = [
  {
    question: "What kind of program does MemorialCard make?",
    answer:
      "MemorialCard (memorialcard.aiotfy.com) by Aiotfy is a browser editor for a four-page US Letter bifold memorial program. One landscape sheet makes four pages, each 5.5 by 8.5 inches. You can begin with the Classic Ivory, Botanical Sage or Warm Minimal template, or start with a blank program.",
  },
  {
    question: "How should a US Letter bifold program be printed?",
    answer:
      "Print the PDF on landscape US Letter at actual size, one PDF page per side, with booklet mode off. Choose double-sided printing with flip on the short edge. Print a test on plain paper first, using the same tray and settings you will use for the programs.",
  },
  {
    question: "Why are the inside pages of my funeral program upside down?",
    answer:
      "If pages 2 and 3 are upside down when you open the cover, the duplex setting turned the sheet on the wrong edge. Switch the duplex edge in the printer driver and print another test. To check the fold, hold the outside upright and turn the sheet like a book across its short edge. Both TOP marks on the inside should still point up.",
  },
  {
    question: "How can I tell if the portrait will print clearly?",
    answer:
      "The editor checks the portrait under Print checks. It shows Print-Ready when the photo reaches 300 DPI at the cover size, and a note that the photo may print softly when it is lower. If you see that note, use a larger original. JPEG and PNG portraits can be used, and about 900 x 1125 px is a suggested starting size.",
  },
  {
    question: "What paper works for a memorial program?",
    answer:
      "Uncoated matte stock around 120 to 160 gsm is a reasonable choice if your printer supports it. Check the duplex weight limit separately, score heavier stock before folding, and let the ink dry before stacking copies. A print shop can add a center score at 5.5 inches.",
  },
  {
    question: "Does MemorialCard save a draft of my program?",
    answer:
      "There is no saved draft. Refreshing the page, closing the tab or leaving the editor can clear your changes, so download the program PDF before you leave. The privacy page states that photos, obituaries, names and program text stay in your browser and are not collected, logged or uploaded.",
  },
];

const context = "https://schema.org";
export function softwareApplicationJsonLd() {
  return {
    "@context": context,
    "@type": "SoftwareApplication",
    name: "MemorialCard",
    applicationCategory: "DesignApplication",
    operatingSystem: "Web Browser",
    url: base + "/",
    description: homeDescription,
    publisher: { "@type": "Organization", name: "Aiotfy" },
  };
}
export function breadcrumbJsonLd(name: string, path: string) {
  return {
    "@context": context,
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: base + "/" },
      { "@type": "ListItem", position: 2, name, item: base + path },
    ],
  };
}
export function howToJsonLd(
  name: string,
  description: string,
  steps: readonly string[],
) {
  return {
    "@context": context,
    "@type": "HowTo",
    name,
    description,
    step: steps.map((text, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      text,
    })),
  };
}
export function faqPageJsonLd(items: readonly FaqItem[]) {
  return {
    "@context": context,
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export const guideLinks = {
  editor: { href: routes[0], label: "Open the editor" },
  printing: { href: routes[1], label: "US Letter bifold printing guide" },
  examples: { href: routes[2], label: "Order of service examples" },
  photo: {
    href: routes[5],
    label: "Choosing a portrait and checking resolution",
  },
  duplex: { href: routes[6], label: "Correcting upside-down inside pages" },
  paper: { href: routes[7], label: "Paper and folding guide" },
  calibration: { href: routes[8], label: "Calibration test sheet guide" },
  textFit: { href: routes[9], label: "Body text size and page fit checks" },
};
