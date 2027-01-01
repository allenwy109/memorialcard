// @vitest-environment jsdom
import { expect, it, vi, afterEach } from "vitest";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import App from "../src/app/editor";
import { hqEvent } from "../src/app/HqControls";
vi.mock("../src/app/HqControls", () => ({ hqEvent: vi.fn() }));
const root = createRoot(
  document.body.appendChild(document.createElement("div")),
);
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
async function click(text: string) {
  const button = Array.from(document.querySelectorAll("button")).find(
    (b) => b.textContent?.trim() === text,
  )!;
  await act(async () => {
    button.click();
    await vi.dynamicImportSettled();
  });
}
async function upload(file: Partial<File>) {
  const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await vi.dynamicImportSettled();
  });
}
it("counts only a portrait accepted into the current version", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  URL.createObjectURL = () => "blob:fixture";
  URL.revokeObjectURL = vi.fn();
  const decode = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = 400;
      naturalHeight = 500;
      decode = decode;
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/png;base64,AAAA",
  );
  await act(async () => root.render(createElement(App)));
  await click("Start blank");
  const file = { type: "image/png" };
  let finish!: () => void;
  decode.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  await upload(file);
  await click("Duplicate version");
  await act(async () => finish());
  expect(hqEvent).not.toHaveBeenCalled();
  await upload(file);
  expect(hqEvent).toHaveBeenCalledExactlyOnceWith("import");
});
