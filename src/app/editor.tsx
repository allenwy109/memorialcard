"use client";
import { useState, useRef } from "react";
import {
  Check,
  ChevronDown,
  LockKeyhole,
  Maximize2,
  X,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Leaf,
  BookOpen,
  AlignCenter,
} from "lucide-react";
import {
  Program,
  Size,
  Template,
  templates,
  sample,
  emptyProgram,
} from "../lib/templates";
import {
  checkPhotoResolution,
  checkTextOverflow,
  coverWarning,
} from "../lib/preflight";
import { buildImpositionLayout, panel } from "../lib/layout";
import { sanitize } from "../lib/sanitize";
import { DownloadButton } from "./controls";

const groups = [
  { title: "Front cover", fields: ["dedication", "name", "dates", "service"] },
  { title: "Order of service", fields: ["orderOfService"] },
  { title: "Obituary", fields: ["obituary"] },
  { title: "Back cover", fields: ["acknowledgements", "poem", "reception"] },
] as const;
const labels: Program = {
  name: "Full name",
  dates: "Dates",
  dedication: "Opening line",
  service: "Service date and location",
  orderOfService: "Service details",
  obituary: "Life story",
  acknowledgements: "Acknowledgements",
  poem: "Poem",
  reception: "Reception",
};
const initialPhoto = { src: "/eleanor.jpg", w: 1122, h: 1402 };
const noPhoto = { src: "", w: 0, h: 0 };
const sizes: Size[] = [10, 9.5, 9];
export default function Editor() {
  const [program, setProgram] = useState(sample),
    [photo, setPhoto] = useState(initialPhoto);
  const [theme, setTheme] = useState<Template>("botanical-sage"),
    [size, setSize] = useState<Size>(10);
  const [inside, setInside] = useState(false),
    [active, setActive] = useState(0);
  const [ticks, setTicks] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const quality = checkPhotoResolution(photo.w, photo.h);
  const reports = checkTextOverflow(program, size, theme === "warm-minimal");
  const issues = reports.filter((r) => r.isOverflowing);
  const nextSize =
    issues.some((report) => report.recommendedFontSize === 9) || size === 9.5
      ? 9
      : 9.5;
  const changed = Object.values(program).some((v) =>
    sanitize(v.replaceAll("?", "")).includes("?"),
  );
  function load(blank: boolean) {
    if (
      (program !== sample || photo !== initialPhoto) &&
      !confirm("Replace the current program and portrait?")
    )
      return;
    setProgram(blank ? emptyProgram : sample);
    setPhoto(blank ? noPhoto : initialPhoto);
    setActive(0);
    setInside(false);
    setSize(10);
  }
  async function upload(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      if (!["image/jpeg", "image/png"].includes(file.type)) throw Error();
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      const src = canvas.toDataURL(file.type, 0.96);
      if (src === "data:,") throw Error();
      setPhoto({ src, w: canvas.width, h: canvas.height });
    } catch {
      alert("Please choose a readable JPEG or PNG portrait.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function generate() {
    const { generateProgramPdf } = await import("../lib/pdf");
    const image =
      photo.src === initialPhoto.src
        ? new Uint8Array(await (await fetch(initialPhoto.src)).arrayBuffer())
        : photo.src;
    return generateProgramPdf(program, theme, size, image, ticks);
  }
  function tabs() {
    return (
      <div className="switch">
        {["Outside", "Inside"].map((title, i) => (
          <button
            key={title}
            aria-pressed={inside === !!i}
            onClick={() => setInside(!!i)}
          >
            {title}
          </button>
        ))}
      </div>
    );
  }
  function spread() {
    return (
      <div className="mat">
        <svg
          className="sheet"
          viewBox="0 0 792 612"
          role="img"
          aria-label={
            inside
              ? "Inside spread, pages 2 and 3"
              : "Outside spread, pages 4 and 1"
          }
        >
          {buildImpositionLayout()[+inside].map(({ page, x }) => (
            <g key={page} transform={`translate(${x},0)`}>
              {panel(page, program, theme, size, !!photo.src).map((m, i) => {
                const { x, y, color } = m;
                switch (m.kind) {
                  case "rect":
                    return (
                      <rect
                        key={i}
                        x={x}
                        y={y}
                        width={m.w}
                        height={m.h}
                        fill={m.stroke ? "none" : color}
                        stroke={color}
                        strokeWidth={m.stroke || 0}
                      />
                    );
                  case "photo":
                    return (
                      <image
                        key={i}
                        x={x}
                        y={y}
                        width="216"
                        height="270"
                        href={photo.src}
                        preserveAspectRatio="xMidYMid slice"
                      />
                    );
                  case "path":
                    return (
                      <path
                        key={i}
                        transform={`translate(${x},${y})`}
                        d={m.d}
                        stroke={color}
                        strokeWidth={m.stroke}
                        fill="none"
                      />
                    );
                  case "text":
                    return (
                      <text
                        key={i}
                        x={x}
                        y={y}
                        textLength={m.length}
                        lengthAdjust="spacingAndGlyphs"
                        fontSize={m.size}
                        fontStyle={
                          m.face === "Times-Italic" ? "italic" : "normal"
                        }
                        fontFamily={
                          m.face === "Helvetica"
                            ? "Arial, sans-serif"
                            : "Times New Roman, serif"
                        }
                        fill={color}
                      >
                        {m.value}
                      </text>
                    );
                }
              })}
            </g>
          ))}
          <path d="M396 0V612" stroke="#DCE3DE" strokeWidth="2" />
          {ticks && <path d="M396 0V10M396 602V612" stroke="#3F5E51" />}
        </svg>
        <div className="captions">
          {(inside
            ? ["Page 2 · Inside left", "Page 3 · Inside right"]
            : ["Page 4 · Back cover", "Page 1 · Front cover"]
          ).map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="hero row">
        <div>
          <h1>Memorial program editor</h1>
          <p>
            4-page bifold <b>·</b> US Letter <b>·</b> Double-sided
          </p>
        </div>
        <div className="actions">
          <button
            className="secondary"
            onClick={() => load(false)}
            title="Load Eleanor Vance (Sample)"
          >
            <FileText />
            Load sample
          </button>
          <DownloadButton generate={generate} />
        </div>
      </div>
      <div className="workspace">
        <section className="card controls">
          <div className="templates">
            <h2>Choose a template</h2>
            <div className="choices">
              {templates.map(({ id, name }, i) => {
                const Icon = [BookOpen, Leaf, AlignCenter][i];
                return (
                  <button
                    key={id}
                    aria-pressed={id === theme}
                    onClick={() => setTheme(id)}
                  >
                    <Icon />
                    {name}
                    {id === theme && <Check className="selected" />}
                  </button>
                );
              })}
            </div>
          </div>
          {groups.map(({ title, fields }, i) => (
            <section className="group" key={title}>
              <button
                className="toggle"
                aria-expanded={active === i}
                onClick={() => {
                  setActive(active === i ? -1 : i);
                  setInside(i === 1 || i === 2);
                }}
              >
                <span>{i + 1}</span>
                {title}
                <ChevronDown />
              </button>
              {active === i && (
                <div className="form" spellCheck={false}>
                  {!i && (
                    <>
                      <div className="sample row">
                        <small>
                          {program === sample
                            ? "Eleanor Vance (Sample)"
                            : "Program details"}
                        </small>
                        <button onClick={() => load(true)}>Start blank</button>
                      </div>
                      <div className="portrait">
                        {photo.src && (
                          <img src={photo.src} alt="Cover portrait" />
                        )}
                        <div>
                          <strong>Portrait photo</strong>
                          <div className="actions">
                            <label className="secondary upload">
                              <Upload />
                              {photo.src ? "Replace photo" : "Upload photo"}
                              <input
                                type="file"
                                accept="image/png,image/jpeg"
                                onChange={(e) => {
                                  upload(e.target.files?.[0]);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            {photo.src && (
                              <button
                                aria-label="Remove portrait"
                                onClick={() => setPhoto(noPhoto)}
                              >
                                <Trash2 />
                              </button>
                            )}
                          </div>
                          <small>JPEG or PNG, ideally 900 x 1125 px</small>
                        </div>
                      </div>
                    </>
                  )}
                  {fields.map((field) => {
                    const props = {
                      value: program[field],
                      onChange: (
                        e: React.ChangeEvent<
                          HTMLInputElement | HTMLTextAreaElement
                        >,
                      ) => setProgram({ ...program, [field]: e.target.value }),
                    };
                    return (
                      <label key={field}>
                        {labels[field]}
                        {i || field === "service" ? (
                          <textarea
                            rows={i === 3 ? 5 : i ? 14 : 2}
                            {...props}
                          />
                        ) : (
                          <input {...props} />
                        )}
                      </label>
                    );
                  })}
                  {!i && coverWarning(program) && (
                    <p className="warning">{coverWarning(program)}</p>
                  )}
                </div>
              )}
            </section>
          ))}
          <div className="settings">
            <div className="row">
              <strong>Body text</strong>
              <div className="switch">
                {sizes.map((s) => (
                  <button
                    key={s}
                    aria-pressed={s === size}
                    onClick={() => setSize(s)}
                  >
                    {s} pt
                  </button>
                ))}
              </div>
            </div>
            <label>
              <input
                type="checkbox"
                checked={ticks}
                onChange={(e) => setTicks(e.target.checked)}
              />{" "}
              Include center fold marks
            </label>
          </div>
        </section>
        <div className="right">
          <section className="card preview">
            <div className="bar row">
              <h2>Live preview</h2>
              {tabs()}
              <button
                onClick={() => dialog.current?.showModal()}
                aria-label="Expand preview"
              >
                <Maximize2 />
              </button>
            </div>
            {spread()}
            <div className="privacy">
              <LockKeyhole />
              Photos and text never leave your browser
            </div>
          </section>
          <dialog ref={dialog}>
            <div className="bar row">
              {tabs()}
              <button
                onClick={() => dialog.current?.close()}
                aria-label="Close preview"
              >
                <X />
              </button>
            </div>
            {spread()}
          </dialog>
          <section className="card checks" aria-live="polite">
            <h2>Print checks</h2>
            <div className={quality.status === "warning" ? "warning" : ""}>
              {quality.status === "ready" ? <CheckCircle2 /> : <AlertCircle />}
              Photo resolution <span>{quality.message}</span>
            </div>
            {coverWarning(program) && (
              <div className="warning">
                <AlertCircle />
                {coverWarning(program)}
              </div>
            )}
            {issues.length ? (
              issues.map((r) => (
                <div className="warning" key={r.page}>
                  <AlertCircle />
                  {r.message}
                </div>
              ))
            ) : (
              <div>
                <CheckCircle2 />
                Body text <span>Pages 2 to 4 fit</span>
              </div>
            )}
            {!!issues.length && size > 9 && (
              <button className="secondary" onClick={() => setSize(nextSize)}>
                Reduce body text to {nextSize} pt
              </button>
            )}
            {changed && (
              <p className="warning">
                Some characters appear as ? in print. Review the preview before
                downloading.
              </p>
            )}
          </section>
          <div className="cal">
            <DownloadButton />
            <a href="/us-letter-bifold-printing-guide/">Printing guide</a>
          </div>
        </div>
      </div>
    </>
  );
}
