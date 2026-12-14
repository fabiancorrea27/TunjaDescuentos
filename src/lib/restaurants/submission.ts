import { z } from "zod";

import { restaurantFields, withZone } from "@/lib/restaurants/draft";

// A visitor proposes a restaurant with exactly the fields an admin edits, plus
// the authorization checkbox: the id is derived server-side and the moderation
// state is decided by review.
export const restaurantSubmission = restaurantFields
  .omit({ id: true })
  .extend({
    consent: z.literal("on", {
      message: "Debes aceptar la política de privacidad.",
    }),
  })
  .transform(withZone);

export type RestaurantSubmission = z.infer<typeof restaurantSubmission>;

export type RestaurantSubmissionState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: Partial<Record<string, string>>;
      // Echoed back so the form can re-fill itself: React resets a form after
      // its action settles, and an uncontrolled field would come back empty.
      values: Record<string, string>;
      // A select only takes its default on mount, so restoring it needs the
      // field remounted: this is what changes the key.
      attempt: number;
    }
  | {
      status: "error";
      message: string;
      // Kept here too: a rate limit or a database failure must not cost the
      // visitor everything they typed.
      values: Record<string, string>;
      attempt: number;
    };

export const RESTAURANT_SUBMISSION_FIELDS = [
  "name",
  "category",
  "neighbourhood",
  "account",
  "consent",
] as const;
