import type { Locator, Page } from "@playwright/test";

// The people page the bot opens inside Telegram (specs/305): "Who's at the
// table?" on its own, no other step of setup. Only this file knows the
// markup.

export class People {
  constructor(private readonly page: Page) {}

  title(): Locator {
    return this.page.getByRole("heading", { level: 1 });
  }

  /** Onboarding's step counter, which this page must not show. */
  step(): Locator {
    return this.page.getByText(/^Step \d of \d$/);
  }

  person(name: string): Locator {
    return this.page.getByRole("article", { name, exact: true });
  }

  people(): Locator {
    return this.page.getByRole("article");
  }

  /** Adds an adult, a child or a toddler. */
  async add(kind: "Adult" | "Child" | "Toddler"): Promise<void> {
    await this.page.getByRole("button", { name: kind, exact: true }).click();
  }
}
