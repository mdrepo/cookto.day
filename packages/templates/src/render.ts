import type { Catalogues, Kind, PluralForms } from "./template.js";

// Putting slots into a template's words (ADR 0034), the way the app does
// (apps/web/src/i18n/format.ts): "{name}" filled, counts in the language's
// plural forms. A template missing in a language is sent in English.

export type Slots = Record<string, unknown>;

export interface Rendered {
  kind: Kind;
  /** The language the words came from. */
  language: string;
  text: string;
  /**
   * A button with a `page` opens it inside the chat, one with a `url`
   * opens it outside (specs/305); the rest come back.
   */
  buttons: { key: string; label: string; page?: string; url?: string }[];
}

function fill(words: string, values: Record<string, string>): string {
  return words.replace(/\{(\w+)\}/g, (hole, name: string) =>
    name in values ? (values[name] ?? hole) : hole,
  );
}

function count(locale: string, forms: PluralForms, n: number): string {
  const form = forms[new Intl.PluralRules(locale).select(n)] ?? forms.other;
  return fill(form, { n: n.toLocaleString(locale) });
}

export function render(
  catalogues: Catalogues,
  language: string,
  id: string,
  slots: Slots = {},
): Rendered {
  const own = catalogues[language]?.[id];
  const template = own ?? catalogues.en[id];
  if (!template) throw new Error(`no-template:${id}`);
  const locale = own ? language : "en";
  const values: Record<string, string> = {};
  for (const [name, value] of Object.entries(slots)) {
    const forms = template.plurals?.[name];
    if (forms && typeof value === "number")
      values[name] = count(locale, forms, value);
    else if (typeof value === "string" || typeof value === "number")
      values[name] = String(value);
  }
  return {
    kind: template.kind,
    language: locale,
    text: fill(template.body, values),
    // A label may name a slot too (specs/270: the dishes to pick from).
    buttons: Object.entries(template.buttons ?? {}).map(([key, words]) => {
      const label = fill(words, values);
      const slot = template.links?.[key];
      const page = slot === undefined ? undefined : values[slot];
      const urlSlot = template.urls?.[key];
      const url = urlSlot === undefined ? undefined : values[urlSlot];
      return {
        key,
        label,
        ...(page !== undefined && { page }),
        ...(url !== undefined && { url }),
      };
    }),
  };
}
