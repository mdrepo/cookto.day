import type { Locator, Page } from "@playwright/test";

// Everything that knows about the page's markup lives here, so specs read in
// the user's words and a markup change is fixed in one place.

export class Kitchen {
  constructor(private readonly page: Page) {}

  /**
   * Opens the app as a household that has done onboarding; with a language,
   * as a reviewer previewing it.
   */
  async open(previewLanguage?: string): Promise<void> {
    await this.page.addInitScript(() => {
      localStorage.setItem("cookto.day:onboarded", "yes");
    });
    await this.page.goto(
      previewLanguage ? `/?preview-language=${previewLanguage}` : "/",
    );
  }

  /** The home page as the server sends it, before any script runs. */
  async servedPage(): Promise<string> {
    return (await this.page.request.get("/")).text();
  }

  /** Opens Settings, where the language is chosen after setup (#84). */
  async openSettings(previewLanguage?: string): Promise<void> {
    await this.page.addInitScript(() => {
      localStorage.setItem("cookto.day:onboarded", "yes");
    });
    await this.page.goto(
      previewLanguage
        ? `/?preview-language=${previewLanguage}#/settings`
        : "/#/settings",
    );
    await this.page
      .getByRole("heading", { level: 1, name: /^(Settings|الإعدادات)$/ })
      .waitFor({ timeout: 5000 });
  }

  /** The language list, wherever the page has one. */
  languageField(): Locator {
    return this.page.getByRole("combobox", { name: "Language" });
  }

  /** The language list's options, as people see them. */
  languages(): Promise<{ name: string; off: boolean }[]> {
    return this.page
      .getByRole("combobox")
      .locator("option")
      .evaluateAll((options) =>
        options.map((o) => ({
          name: o.textContent.trim(),
          off: (o as HTMLOptionElement).disabled,
        })),
      );
  }

  /** As if they'd chosen this language on an earlier visit. */
  async savedLanguage(code: string): Promise<void> {
    await this.page.addInitScript((c) => {
      localStorage.setItem("cookto.day:language", c);
    }, code);
  }

  title(): Locator {
    return this.page.getByRole("heading", { level: 1 });
  }

  /** The empty state: the one region in the page's main part. */
  emptyState(): Locator {
    return this.page.getByRole("main").getByRole("region");
  }

  /** "ltr" or "rtl": the direction the whole page is laid out in. */
  direction(): Promise<string> {
    return this.page.evaluate(
      () => getComputedStyle(document.documentElement).direction,
    );
  }

  /** Which side of the screen the header's tagline starts from. */
  taglineStartsFrom(): Promise<"left" | "right"> {
    // The tagline: the paragraph under the page's title.
    return this.page
      .locator("header p")
      .first()
      .evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getClientRects()[0];
        const box = el.getBoundingClientRect();
        if (!text) throw new Error("the tagline has no text");
        return text.left - box.left < box.right - text.right ? "left" : "right";
      });
  }

  /** Presses Tab until the language list has focus, as a keyboard user would. */
  async tabToLanguageList(): Promise<void> {
    const list = this.page.getByRole("combobox");
    for (let i = 0; i < 10; i++) {
      await this.page.keyboard.press("Tab");
      if (await list.evaluate((el) => el === document.activeElement)) return;
    }
    throw new Error("Tab never reached the language list");
  }

  /** The outline around whatever has focus, and the page's action colour. */
  focusOutline(): Promise<{
    width: number;
    style: string;
    offset: number;
    colour: string;
    actionColour: string;
  }> {
    return this.page.evaluate(() => {
      const el = document.activeElement;
      if (!el) throw new Error("nothing has focus");
      const s = getComputedStyle(el);
      const probe = document.createElement("span");
      probe.style.color = "var(--color-accent)";
      document.body.append(probe);
      const actionColour = getComputedStyle(probe).color;
      probe.remove();
      return {
        width: parseFloat(s.outlineWidth),
        style: s.outlineStyle,
        offset: parseFloat(s.outlineOffset),
        colour: s.outlineColor,
        actionColour,
      };
    });
  }

  /** Line height of the empty state's sentence, as a multiple of its text size. */
  lineHeight(): Promise<number> {
    return this.emptyState()
      .getByRole("paragraph")
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return parseFloat(s.lineHeight) / parseFloat(s.fontSize);
      });
  }

  /**
   * The language list as it's drawn: its size, corners and border, and the
   * down arrow drawn with it, if there is one, and which side it sits on.
   */
  languageList(): Promise<{
    height: number;
    radius: string;
    border: string;
    arrow: "left" | "right" | "none";
  }> {
    return this.page.getByRole("combobox").evaluate((el) => {
      const s = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      // The arrow is an icon beside the select, inside the same frame.
      const icon = el.parentElement?.querySelector("svg");
      const middle = box.left + box.width / 2;
      const arrow = icon
        ? icon.getBoundingClientRect().left < middle
          ? "left"
          : "right"
        : "none";
      return {
        height: Math.round(box.height),
        radius: s.borderTopLeftRadius,
        border: `${s.borderTopStyle} ${s.borderTopWidth}`,
        arrow,
      };
    });
  }
}
