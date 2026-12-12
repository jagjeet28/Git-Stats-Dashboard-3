import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { fmt, Input, Modal, ErrorBoundary } from "./components";
import { useDebounce } from "./hooks";
import { useStore } from "./store";
import { AuthProvider, ToastProvider } from "./context";
import Login from "./pages/Login";

describe("unit: helpers", () => {
  it("fmt shortens big numbers", () => {
    expect(fmt(999)).toBe("999");
    expect(fmt(1500)).toBe("1.5k");
    expect(fmt(2500000)).toBe("2.5m");
  });
});

describe("unit: hooks", () => {
  it("useDebounce waits before updating", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: "a" } });
    rerender({ v: "ab" });
    expect(result.current).toBe("a");
    act(() => { vi.advanceTimersByTime(400); });
    expect(result.current).toBe("ab");
    vi.useRealTimers();
  });
});

describe("unit: zustand store", () => {
  beforeEach(() => useStore.setState({ bookmarks: [], recent: [] }));
  it("bookmark CRUD works and ignores duplicates", () => {
    const s = useStore.getState();
    s.addBookmark({ login: "palak" });
    s.addBookmark({ login: "palak" });
    expect(useStore.getState().bookmarks).toHaveLength(1);
    s.updateNote("palak", "my profile");
    expect(useStore.getState().bookmarks[0].note).toBe("my profile");
    s.removeBookmark("palak");
    expect(useStore.getState().bookmarks).toHaveLength(0);
  });
  it("recent searches keep 5 unique items, newest first", () => {
    ["a", "b", "c", "d", "e", "f", "a"].forEach((u) => useStore.getState().addRecent(u));
    expect(useStore.getState().recent).toEqual(["a", "f", "e", "d", "c"]);
  });
});

describe("UI: components", () => {
  it("Input shows its error message", () => {
    render(<Input label="name" error="Too short" />);
    expect(screen.getByText("Too short")).toBeInTheDocument();
  });
  it("Modal shows content and closes on Esc", () => {
    const onClose = vi.fn();
    const { rerender } = render(<Modal open={false} onClose={onClose}>hello</Modal>);
    expect(screen.queryByText("hello")).toBeNull();
    rerender(<Modal open onClose={onClose}>hello</Modal>);
    expect(screen.getByText("hello")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
  it("ErrorBoundary shows a fallback when a child crashes", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Boom = () => { throw new Error("boom"); };
    render(<ErrorBoundary><Boom /></ErrorBoundary>);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });
});

describe("integration: login form", () => {
  const setup = () => render(<MemoryRouter><AuthProvider><ToastProvider><Login /></ToastProvider></AuthProvider></MemoryRouter>);
  it("shows validation errors for empty input", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: /login/i }));
    expect(screen.getByText(/at least 3 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
  });
  it("accepts valid input and shows a welcome toast", async () => {
    setup();
    const [name, pass] = screen.getAllByRole("textbox").concat([document.querySelector('input[type="password"]')]);
    await userEvent.type(name, "Palak");
    await userEvent.type(pass, "secret1");
    await userEvent.click(screen.getByRole("button", { name: /login/i }));
    expect(await screen.findByText(/welcome, palak/i)).toBeInTheDocument();
  });
});

import { validRepoName, createRepo, ghApi } from "./gh";
describe("GitHub repo creation", () => {
  it("validates repository names like GitHub does", () => {
    expect(validRepoName("my-app_1.0")).toBe(true);
    expect(validRepoName("my app")).toBe(false);
    expect(validRepoName("..")).toBe(false);
    expect(validRepoName("")).toBe(false);
  });
  it("sends the right payload to GitHub", async () => {
    const post = vi.spyOn(ghApi, "post").mockResolvedValue({ data: { full_name: "me/demo" } });
    const repo = await createRepo({ name: "demo", description: "d", isPrivate: true, readme: true });
    expect(post).toHaveBeenCalledWith("/user/repos", { name: "demo", description: "d", private: true, auto_init: true });
    expect(repo.full_name).toBe("me/demo");
  });
});
