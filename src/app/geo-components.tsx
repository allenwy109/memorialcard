import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  howToJsonLd,
  guideLinks,
  type FaqItem,
} from "../lib/geo";

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function Breadcrumb({ name, path }: { name: string; path: string }) {
  return <JsonLd data={breadcrumbJsonLd(name, path)} />;
}

export function ScrollTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <section className="card">
      <p className="scroll-hint">Scroll sideways to view all columns</p>
      <div
        className="scroll-table"
        role="region"
        aria-label={caption}
        tabIndex={0}
      >
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {headers.map((header) => (
                <th scope="col" key={header}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...cells]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {cells.map((cell, i) => (
                  <td key={headers[i + 1]}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function FaqSection({ items }: { items: readonly FaqItem[] }) {
  return (
    <section className="card">
      <h2>Frequently asked questions</h2>
      <dl className="faq-list">
        {items.map(({ question, answer }) => (
          <div key={question}>
            <dt>{question}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
      <JsonLd data={faqPageJsonLd(items)} />
    </section>
  );
}

type GuideKey = keyof typeof guideLinks;
export function RelatedGuides({
  links,
  title = "Related guides",
}: {
  links: readonly GuideKey[];
  title?: string;
}) {
  return (
    <section className="card guide-links">
      <h2>{title}</h2>
      <ul>
        {links.map((key) => (
          <li key={key}>
            <a href={guideLinks[key].href}>{guideLinks[key].label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

type InstructionsProps = {
  name: string;
  description: string;
  steps: readonly string[];
};
export function Instructions(props: InstructionsProps) {
  return (
    <>
      <h2>{props.name}</h2>
      <p>{props.description}</p>
      <StepList {...props} />
    </>
  );
}
function StepList({ name, description, steps }: InstructionsProps) {
  return (
    <>
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <JsonLd data={howToJsonLd(name, description, steps)} />
    </>
  );
}

export function GuideIntro({
  title,
  path,
  answer,
  steps,
  children,
}: {
  children?: React.ReactNode;
  title: string;
  path: string;
  answer: string;
  steps: readonly string[];
}) {
  return (
    <>
      <Breadcrumb name={title} path={path} />
      <h1>{title}</h1>
      <p>{answer}</p>
      {children}
      <section className="card">
        <h2>Before printing</h2>
        <StepList name={title} description={answer} steps={steps} />
      </section>
    </>
  );
}
