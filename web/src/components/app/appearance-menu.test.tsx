import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { AppearanceMenu } from "./appearance-menu";
import { PALETTE_KEY } from "@/lib/palettes";

// jsdom has no matchMedia; next-themes reads it for the "system" theme.
window.matchMedia ??= ((query: string) => ({
  matches: false, media: query, onchange: null,
  addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

afterEach(() => {
  document.documentElement.removeAttribute("data-palette");
  localStorage.clear();
});

describe("AppearanceMenu", () => {
  it("opens from the sidebar button and applies a colour theme", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider attribute="class">
        <AppearanceMenu />
      </ThemeProvider>,
    );
    expect(screen.queryByRole("dialog", { name: "Appearance" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Theme" }));
    const dialog = screen.getByRole("dialog", { name: "Appearance" });

    await user.click(screen.getByRole("radio", { name: "Forest" }));
    expect(document.documentElement.getAttribute("data-palette")).toBe("forest");
    expect(localStorage.getItem(PALETTE_KEY)).toBe("forest");
    expect(screen.getByRole("radio", { name: "Forest" })).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("radio", { name: "Classic" }));
    expect(document.documentElement.hasAttribute("data-palette")).toBe(false);

    await user.keyboard("{Escape}");
    expect(dialog).not.toBeInTheDocument();
  });
});
