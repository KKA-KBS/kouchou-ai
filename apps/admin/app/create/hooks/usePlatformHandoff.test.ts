import { act, renderHook, waitFor } from "@testing-library/react";
import { usePlatformHandoff } from "./usePlatformHandoff";

const PLATFORM = "https://platform.example.jp";

const payload = {
  csv: '"id","comment","年代"\r\n"r1-q1","意見です","30代"\r\n',
  fileName: "case-q1-abc.csv",
  slug: "case-q1-abc",
  title: "設問",
  intro: "案件の説明",
  columns: ["id", "comment", "年代"],
  attributeColumns: ["年代"],
  count: 1,
};

function targets() {
  return {
    fill: jest.fn(),
    setCsv: jest.fn(),
    setRecommended: jest.fn(),
    setCsvColumns: jest.fn(),
    setSelectedCommentColumn: jest.fn(),
    setSelectedAttributeColumns: jest.fn(),
  };
}

function send(data: unknown, origin: string, source: unknown) {
  const event = new MessageEvent("message", { data, origin });
  Object.defineProperty(event, "source", { value: source });
  window.dispatchEvent(event);
}

describe("usePlatformHandoff", () => {
  let opener: { postMessage: jest.Mock };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_PLATFORM_ORIGIN = PLATFORM;
    opener = { postMessage: jest.fn() };
    Object.defineProperty(window, "opener", { value: opener, configurable: true });
    window.history.pushState({}, "", "/create?from=platform");
  });

  afterEach(() => {
    Reflect.deleteProperty(process.env, "NEXT_PUBLIC_PLATFORM_ORIGIN");
    window.history.pushState({}, "", "/");
  });

  it("does nothing without from=platform", () => {
    window.history.pushState({}, "", "/create");
    const { result } = renderHook(() => usePlatformHandoff(targets()));

    expect(result.current.state).toBe("none");
    expect(opener.postMessage).not.toHaveBeenCalled();
  });

  it("tells the platform it is ready and fills the form with the received CSV", async () => {
    const t = targets();
    const { result } = renderHook(() => usePlatformHandoff(t));

    expect(result.current.state).toBe("waiting");
    expect(opener.postMessage).toHaveBeenCalledWith({ type: "kouchou-create-ready" }, PLATFORM);

    act(() => send({ type: "kouchou-create-data", payload }, PLATFORM, opener));

    await waitFor(() => expect(result.current.state).toBe("received"));
    expect(t.fill).toHaveBeenCalledWith({ input: "case-q1-abc", question: "設問", intro: "案件の説明" });
    const file = t.setCsv.mock.calls[0][0] as File;
    expect(file.name).toBe("case-q1-abc.csv");
    expect(t.setCsvColumns).toHaveBeenCalledWith(["comment", "年代"]);
    expect(t.setSelectedCommentColumn).toHaveBeenCalledWith("comment");
    expect(t.setSelectedAttributeColumns).toHaveBeenCalledWith(["年代"]);
    expect(t.setRecommended).toHaveBeenCalledWith(1);
    expect(result.current.count).toBe(1);
    expect(opener.postMessage).toHaveBeenCalledWith({ type: "kouchou-create-received" }, PLATFORM);
  });

  it("ignores data from another origin or window", async () => {
    const t = targets();
    const { result } = renderHook(() => usePlatformHandoff(t));

    act(() => send({ type: "kouchou-create-data", payload }, "https://evil.example.com", opener));
    act(() => send({ type: "kouchou-create-data", payload }, PLATFORM, {}));

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(t.fill).not.toHaveBeenCalled();
    expect(result.current.state).toBe("waiting");
  });

  it("fails when the page was not opened from the platform", () => {
    Object.defineProperty(window, "opener", { value: null, configurable: true });
    const { result } = renderHook(() => usePlatformHandoff(targets()));

    expect(result.current.state).toBe("failed");
  });
});
