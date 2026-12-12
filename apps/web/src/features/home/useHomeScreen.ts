import { plannedSlots } from "@cookto/engine";
import { useQuery } from "@tanstack/react-query";
import { count, fill } from "../../i18n/format.js";
import { useWords } from "../../i18n/useWords.js";
import { membersQuery, now, queries } from "../../platform.js";
import { chooseReceiptPhoto } from "../../receipt.js";
import { go } from "../../routes.js";
import { useUsedUpNote } from "../../usedUp.js";

/** The home screen's words, in the chosen language (ADR 0022: the screen hook). */
export function useHomeScreen() {
  const { locale, t } = useWords();
  // Food used up from "Use soon" gets its Undo here too (#116).
  const usedUp = useUsedUpNote();
  const { data } = useQuery(
    {
      ...membersQuery,
      select: (members) => ({
        people: members.length,
        meals: plannedSlots(members).length,
      }),
    },
    queries,
  );
  return {
    ...t,
    usedUp,
    /**
     * Today, above the title: "Wednesday 14 October" (#84). The build's
     * drawing has no browser and no date: it would show the day it was built
     * (#298). A no-break space keeps the line's height, so nothing moves.
     */
    date:
      typeof location === "undefined"
        ? " "
        : new Intl.DateTimeFormat(locale, {
            weekday: "long",
            day: "numeric",
            month: "long",
          }).format(now()),
    /** "2 people · 5 meals a day", and Edit (specs/65, criterion 5). */
    household:
      data && data.people > 0
        ? {
            line: fill(t.household, {
              people: count(locale, t.peopleCount, data.people),
              meals: count(locale, t.mealCount, data.meals),
            }),
            edit: t.edit,
            onEdit: () => {
              go("who");
            },
          }
        : null,
    /** A receipt photo, from Today (specs/129). */
    receipt: { label: t.addReceipt, run: chooseReceiptPhoto },
  };
}
