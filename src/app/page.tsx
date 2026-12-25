import { meta } from "../lib/meta";
import {
  homeDescription,
  homeSteps,
  MEMORIAL_FAQS,
  softwareApplicationJsonLd,
} from "../lib/geo";
import {
  JsonLd,
  Instructions,
  RelatedGuides,
  FaqSection,
} from "./geo-components";
import Editor from "./editor";

export const metadata = meta(
  0,
  "Free Memorial Program Editor",
  homeDescription,
);
export default function Home() {
  return (
    <>
      <Editor />
      <article className="home-geo">
        <JsonLd data={softwareApplicationJsonLd()} />
        <section className="card">
          <Instructions
            name="How to prepare and print a four-page program"
            description={homeDescription}
            steps={homeSteps}
          />
        </section>
        <RelatedGuides
          title="Printing and preparation guides"
          links={["printing", "photo", "duplex", "paper", "examples"]}
        />
        <FaqSection items={MEMORIAL_FAQS} />
      </article>
    </>
  );
}
