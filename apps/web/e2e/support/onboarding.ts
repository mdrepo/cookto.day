import type { Locator, Page } from "@playwright/test";

// The onboarding steps, in the user's words: what they see and press. Only
// this file knows the markup (see kitchen.ts).

export class Onboarding {
  constructor(private readonly page: Page) {}

  /** A first visit: nothing saved. */
  async open(): Promise<void> {
    await this.page.goto("/");
  }

  /** Step 1 again, by its address: where they live. */
  async openWhere(): Promise<void> {
    await this.page.goto("/#/start/where");
  }

  title(): Locator {
    return this.page.getByRole("heading", { level: 1 });
  }

  /** All a step says: its line under the title sits in the header, outside main. */
  screen(): Locator {
    return this.page.locator("body");
  }

  step(): Locator {
    return this.page.getByText(/^Step \d of \d$/);
  }

  country(name: string): Locator {
    return this.page.getByRole("radio", { name: new RegExp(name) });
  }

  /** The card a country's radio sits in, with its currency and shops. */
  countryCard(name: string): Locator {
    return this.page.locator("label").filter({
      has: this.page.getByRole("radio", { name: new RegExp(name) }),
    });
  }

  button(name: string): Locator {
    return this.page.getByRole("button", { name, exact: true });
  }

  async next(): Promise<void> {
    await this.button("Next").click();
  }

  /** Adds an adult, a child or a toddler. */
  async add(kind: "Adult" | "Child" | "Toddler"): Promise<void> {
    await this.button(kind).click();
  }

  person(name: string): Locator {
    return this.page.getByRole("article", { name, exact: true });
  }

  people(): Locator {
    return this.page.getByRole("article");
  }

  meal(person: string, meal: string): Locator {
    return this.person(person).getByRole("button", { name: meal, exact: true });
  }

  async remove(person: string): Promise<void> {
    await this.person(person)
      .getByRole("button", { name: `Remove ${person}` })
      .click();
  }

  /** A person's name box, while their card is open. */
  nameBox(person: string): Locator {
    return this.person(person).getByRole("textbox", {
      name: "Name (optional)",
    });
  }

  /** Opens a person's card when it's folded to one line (#114). */
  async openCard(person: string): Promise<void> {
    const folded = this.person(person).getByRole("button", { expanded: false });
    if ((await folded.count()) > 0) await folded.click();
  }

  async name(person: string, name: string): Promise<void> {
    await this.openCard(person);
    await this.nameBox(person).fill(name);
  }

  /** A cuisine on "What do you cook?", ticked or not (specs/263). */
  cuisine(name: string): Locator {
    return this.page.getByRole("button", { name: new RegExp(`^${name} ·`) });
  }

  /** Ticks or unticks a cuisine on "What do you cook?". */
  async tick(name: string): Promise<void> {
    await this.cuisine(name).click();
  }

  /** "All set": who a meal is planned for, as the row for that meal says. */
  plannedFor(meal: string): Locator {
    return this.page.getByRole("listitem").filter({ hasText: meal });
  }

  /** Home's line about the household: "2 people · 5 meals a day". */
  household(): Locator {
    return this.page.getByText(/ a day$/);
  }

  emptyKitchen(): Locator {
    return this.page.getByRole("main").getByRole("region");
  }
}
