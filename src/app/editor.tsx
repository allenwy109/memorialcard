"use client";
import {hqEvent} from "../app/HqControls";
import { useEffect, useState, useRef } from "react";
import {useAccess} from "../app/BillingAccount";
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
import { DownloadButton } from "./controls";

import { getAccess } from "./BillingAccount";
import { bindProject, clearVersions, trackProject, versionKey } from "../lib/billingSandbox";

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
const captions = ["Front cover", "Inside left", "Inside right", "Back cover"];
const initialPhoto = { src: "/eleanor.jpg", w: 1122, h: 1402 };
const noPhoto = { src: "", w: 0, h: 0 };
const sizes: Size[] = [10, 9.5, 9];
export default function Editor() {
  const access = useAccess();
  const [presetNote, notePreset] = useState("");
  const portraitRevision = useRef(0);

  async function preset(write: boolean) {
    if (!access) return;
    try {
      if (write) {
        if (!confirm("Save text and layout without photos on this device until you delete them? This replaces the same version.")) return;
        const verified = await access.verify(program.name);
        if (!verified) return;
        const { key, projectId } = verified;
        localStorage.setItem(key, JSON.stringify({ projectId, program, theme, size }));
        notePreset("Saved on this device.");
      } else {
        await access.verify();
        const raw = localStorage.getItem(versionKey(access));
        if (!raw) return notePreset("No local version found.");
        const saved = JSON.parse(raw);
        const projectId = await bindProject(localStorage, access, saved.program.name);
        if (!projectId || (saved.projectId && saved.projectId !== projectId) || getAccess() !== access)
          throw Error("This version does not match the active workspace.");
        portraitRevision.current += 1;
        setPhoto(noPhoto);
        setProgram(saved.program);
        setTheme(saved.theme);
        setSize(saved.size);
        notePreset("Loaded without a portrait.");
      }
    } catch (error) {
      notePreset(error instanceof Error ? error.message : "Could not access local settings.");
    }
  }

  function clearLocalData() {
    if (!confirm("Delete all saved memorial versions on this browser and clear the editor?")) return;
    try {
      clearVersions(localStorage);
      portraitRevision.current += 1;
      setProgram(emptyProgram);
      setPhoto(noPhoto);
      notePreset("Local memorial data cleared.");
    } catch {
      notePreset("Could not clear local data. Check browser storage settings.");
    }
  }
  const [program, setProgram] = useState(sample),
    [photo, setPhoto] = useState(initialPhoto);
  useEffect(() => process.env.NEXT_PUBLIC_BILLING_ORIGIN ? trackProject(program.name) : undefined, [program.name]);
  const [theme, setTheme] = useState<Template>("botanical-sage"),
    [size, setSize] = useState<Size>(10);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 640px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [selected, setSelected] = useState(1),
    [active, setActive] = useState(0);
  const [ticks, setTicks] = useState(true);
  const [crop,setCrop]=useState<"top"|"center"|"bottom">("center");
  const uploadVersion=useRef(0);
  const currentDraft={program,photo,theme,size,ticks,crop};
  const [versions,setVersions]=useState([currentDraft]);
  const [version,setVersion]=useState(0);
  function switchVersion(index:number){
    if(index===version||index>=5)return;
    uploadVersion.current++;
    const next=versions.slice();
    next[version]=currentDraft;
    const draft=next[index]??{...currentDraft,program:{...program}};
    next[index]=draft;
    setVersions(next);setVersion(index);
    setProgram(draft.program);setPhoto(draft.photo);setTheme(draft.theme);
    setSize(draft.size);setTicks(draft.ticks);setCrop(draft.crop);
  }
  const dialog = useRef<HTMLDialogElement>(null);
  const quality = checkPhotoResolution(photo.w, photo.h);
  const reports = checkTextOverflow(program, size, theme === "warm-minimal");
  const issues = reports.filter((r) => r.isOverflowing);
  const nextSize =
    issues.some((report) => report.recommendedFontSize === 9) || size === 9.5
      ? 9
      : 9.5;
  const inside = selected === 2 || selected === 3;
  const panels = buildImpositionLayout()[+inside].filter(
    ({ page }) => !mobile || page === selected,
  );
  const caption = (page: number) => `Page ${page} · ${captions[page - 1]}`;
  function load(blank: boolean) {
    if (
      (program !== sample || photo !== initialPhoto) &&
      !confirm("Replace the current program and portrait?")
    )
      return;
    setProgram(blank ? emptyProgram : sample);
    if (!blank) hqEvent('sample');
    uploadVersion.current++;setCrop("center");
    setPhoto(blank ? noPhoto : initialPhoto);
    setActive(0);
    setSelected(1);
    setSize(10);
    portraitRevision.current += 1;
  }
  async function upload(file?: File) {
    if (!file) return;
    const request=++uploadVersion.current;
    const url = URL.createObjectURL(file);
    const revision = ++portraitRevision.current;
    try {
      if (!["image/jpeg", "image/png"].includes(file.type)) throw Error();
      const img = new Image();
      img.src = url;
      await img.decode();
      if (revision !== portraitRevision.current) return;
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      const src = canvas.toDataURL(file.type, 0.96);
      if (src === "data:,") throw Error();
      if(request!==uploadVersion.current)return;
      setCrop("center");
      setPhoto({ src, w: canvas.width, h: canvas.height });
      hqEvent("import");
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
    const pdf=await generateProgramPdf(program,theme,size,image,ticks,crop);hqEvent('result');return pdf;
  }
  function tabs() {
    const titles = mobile
      ? ["Page 1", "Page 2", "Page 3", "Page 4"]
      : ["Outside", "Inside"];
    return (
      <div className="switch">
        {titles.map((title, i) => (
          <button
            key={title}
            aria-pressed={mobile ? selected === i + 1 : inside === !!i}
            onClick={() => setSelected(i + 1)}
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
          viewBox={mobile ? `${panels[0].x} 0 396 612` : "0 0 792 612"}
          role="img"
          aria-label={
            mobile
              ? caption(selected)
              : inside
                ? "Inside spread, pages 2 and 3"
                : "Outside spread, pages 4 and 1"
          }
        >
          {panels.map(({ page, x }) => (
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
                        preserveAspectRatio={crop==="top"?"xMidYMin slice":crop==="bottom"?"xMidYMax slice":"xMidYMid slice"}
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
          {!mobile && <path d="M396 0V612" stroke="#DCE3DE" strokeWidth="2" />}
          {!mobile && ticks && (
            <path d="M396 0V10M396 602V612" stroke="#3F5E51" />
          )}
        </svg>
        <div className="captions">
          {panels.map(({ page }) => (
            <span key={page}>{caption(page)}</span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      {process.env.NEXT_PUBLIC_BILLING_ORIGIN && access && (
        <div>
          {process.env.NEXT_PUBLIC_BILLING_ORIGIN === "https://billing-sandbox.aiotfy.com" && "Sandbox · "}{access.sku} active
          <button type="button" onClick={() => preset(true)}>Save version</button>
          <button type="button" onClick={() => preset(false)}>Load</button>
          <button type="button" onClick={() => {
            localStorage.removeItem(versionKey(access));
            notePreset("Removed.");
          }}>Delete local copy</button>
        </div>
      )}
      <button type="button" onClick={clearLocalData}>Clear local memorial data</button>
      <span role="status">{presetNote}</span>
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
          <DownloadButton generate={async () => {
            if (process.env.NEXT_PUBLIC_BILLING_ORIGIN) {
              if (!access) throw Error("Open a purchased workspace first.");
              if (!(await access.verify(program.name))) throw Error("Workspace unavailable.");
            }
            return generate();
          }} />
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
                  setSelected(i + 1);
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
                                onClick={() => {uploadVersion.current++;setPhoto(noPhoto)}}
                              >
                                <Trash2 />
                              </button>
                            )}
                          </div>
                          {photo.src && <label>Portrait crop <select value={crop} onChange={e=>setCrop(e.target.value as typeof crop)}>
                            <option value="top">Top</option><option value="center">Center</option><option value="bottom">Bottom</option>
                          </select></label>}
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
            <div className="actions">
              {versions.map((_,i)=><button key={i} aria-pressed={version===i} onClick={()=>switchVersion(i)}>Version {i+1}</button>)}
              <button disabled={versions.length>=5} onClick={()=>switchVersion(versions.length)}>Duplicate version</button>
            </div>
            <p>Up to five versions in this tab. Reloading clears them. Outside: back then front. Inside: pages 2 and 3.</p>
            {issues.length>0 && <p role="alert">{issues.length} sections exceed the print area. Shorten text or reduce font size before export.</p>}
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
