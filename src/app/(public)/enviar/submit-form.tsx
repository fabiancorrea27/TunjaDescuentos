"use client";

import { useActionState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";

import { submitOffer } from "@/app/(public)/enviar/actions";
import type { SubmissionState } from "@/lib/offers/submission";
import type { RestaurantSummary } from "@/lib/offers/types";

const initialState: SubmissionState = { status: "idle" };

// Module-level so the identity is stable across renders: an inline `subscribe`
// would resubscribe on every one of them.
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const types = [
  { value: "discount", label: "Descuento" },
  { value: "two_for_one", label: "2x1" },
  { value: "combo", label: "Combo" },
  { value: "freebie", label: "Algo gratis" },
] as const;

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong mt-2 inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Enviando…" : "Enviar oferta"}
    </button>
  );
}

type FieldProps = {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  initial?: string;
};

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p className="text-danger text-sm" id={id}>
      {message}
    </p>
  );
}

function TextField({
  name,
  label,
  error,
  hint,
  initial,
  type = "text",
}: FieldProps & { type?: string }) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <input
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
        defaultValue={initial}
        id={name}
        name={name}
        type={type}
      />
      {hint ? (
        <p className="text-muted text-xs" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={errorId} message={error} /> : null}
    </div>
  );
}

// Mirrors the real form's shape: the same seven fields in the same order, with
// the description and the date pair at their real sizes. A skeleton that does
// not match makes the page jump when the fields arrive (measured: 223px before
// this was tuned).
function FormSkeleton() {
  // "hint" = label + input + helper line, which is what most of the real fields
  // render. Getting these right is what keeps the page from jumping.
  const rows = ["hint", "hint", "textarea", "hint", "plain", "hint", "dates"];

  return (
    <div
      aria-busy="true"
      className="mt-8 flex flex-col gap-8"
      data-testid="form-skeleton"
    >
      <div className="border-line flex flex-col gap-5 border-t pt-6">
        {rows.map((kind, index) => (
          <div className="flex flex-col gap-1.5" key={index}>
            <div className="bg-line h-5 w-32 animate-pulse rounded" />

            {kind === "dates" ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="bg-line h-11 animate-pulse rounded-lg" />
                <div className="bg-line h-11 animate-pulse rounded-lg" />
              </div>
            ) : (
              <div
                className={`bg-line w-full animate-pulse rounded-lg ${
                  kind === "textarea" ? "h-24" : "h-11"
                }`}
              />
            )}

            {kind === "hint" ? (
              <div className="bg-line h-4 w-56 animate-pulse rounded" />
            ) : null}
          </div>
        ))}
      </div>

      <div className="border-line flex flex-col gap-5 border-t pt-6">
        <div className="bg-line h-4 w-32 animate-pulse rounded" />
        <div className="bg-line h-11 w-full animate-pulse rounded-lg" />
        <div className="bg-line h-4 w-56 animate-pulse rounded" />
      </div>

      {/* The submit button carries `mt-2` of its own. */}
      <div className="bg-line mt-2 h-11 w-full animate-pulse rounded-lg" />
      <span className="sr-only">Cargando el formulario</span>
    </div>
  );
}

export function SubmitForm({ restaurants }: { restaurants: RestaurantSummary[] }) {
  const [state, action] = useActionState(submitOffer, initialState);
  // The form is submitted by a server action, which needs React running to send
  // it. Rendering the fields before that only invites someone to fill in nine
  // of them and press a button that does nothing, so the server sends a
  // skeleton and the fields arrive once hydration is done.
  const hydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (!hydrated) {
    return <FormSkeleton />;
  }

  const errors = state.status === "invalid" ? state.errors : {};

  // A form action resets the form when it settles, which emptied every field and
  // made the sender retype the whole offer to fix one. The action hands the raw
  // values back, so they return as the defaults the reset falls back to.
  //
  // `key` is what makes the select follow: an input restores its `defaultValue`
  // on the native reset, but a select only reads its default when it mounts. The
  // key changes per rejection, so the whole form remounts and every field —
  // select included — comes back with what was sent.
  const sent = state.status === "invalid" ? state.values : undefined;
  const attempt = state.status === "invalid" ? state.attempt : 0;
  const initial = (name: string) => sent?.[name] ?? "";

  return (
    <form
      action={action}
      className="mt-8 flex flex-col gap-8"
      key={attempt}
      noValidate
    >
      {state.status === "error" ? (
        <p className="text-danger text-sm" role="alert">
          {state.message}
        </p>
      ) : null}

      {/* Two groups, split by a rule: what the offer is, and how to reach the
          person who sent it. Contact is not published, so it deliberately sits
          apart from the offer's own fields. */}
      <fieldset className="border-line flex flex-col gap-5 border-t pt-6">
        <legend className="sr-only">La oferta</legend>

        <div className="flex flex-col gap-1.5">
          <label className="text-ink text-sm font-medium" htmlFor="restaurantId">
            Restaurante
          </label>
          <select
            aria-describedby={
              errors.restaurantId ? "restaurantId-error" : "restaurantId-hint"
            }
            aria-invalid={errors.restaurantId ? true : undefined}
            className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
            defaultValue={initial("restaurantId")}
            id="restaurantId"
            name="restaurantId"
          >
            <option disabled value="">
              Elige tu restaurante
            </option>
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.zone === null
                  ? `${restaurant.name} · ${restaurant.category}`
                  : `${restaurant.name} · ${restaurant.category} · ${restaurant.zone}`}
              </option>
            ))}
          </select>
          <p className="text-muted text-xs" id="restaurantId-hint">
            Si el tuyo no está en la lista, escríbenos y lo añadimos.
          </p>
          {errors.restaurantId ? (
            <FieldError id="restaurantId-error" message={errors.restaurantId} />
          ) : null}
        </div>

        <TextField
          error={errors.title}
          initial={initial("title")}
          label="Título de la oferta"
          name="title"
        />

        <div className="flex flex-col gap-1.5">
          <label className="text-ink text-sm font-medium" htmlFor="description">
            Descripción
          </label>
          <textarea
            aria-describedby={
              errors.description ? "description-error" : undefined
            }
            aria-invalid={errors.description ? true : undefined}
            className="border-line bg-surface text-ink min-h-24 rounded-lg border px-3 py-2 text-base"
            defaultValue={initial("description")}
            id="description"
            name="description"
            rows={4}
          />
          {errors.description ? (
            <FieldError id="description-error" message={errors.description} />
          ) : null}
        </div>

        <TextField
          error={errors.conditions}
          hint="Restricciones, horarios o «ninguna»."
          initial={initial("conditions")}
          label="Condiciones"
          name="conditions"
        />

        <div className="flex flex-col gap-1.5">
          <label className="text-ink text-sm font-medium" htmlFor="type">
            Tipo de promoción
          </label>
          <select
            aria-describedby={errors.type ? "type-error" : undefined}
            aria-invalid={errors.type ? true : undefined}
            className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
            defaultValue={initial("type")}
            id="type"
            name="type"
          >
            <option disabled value="">
              Elige una opción
            </option>
            {types.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.type ? <FieldError id="type-error" message={errors.type} /> : null}
        </div>

        <TextField
          error={errors.value}
          hint="El descuento, qué incluye el combo o qué se regala."
          initial={initial("value")}
          label="Valor de la oferta"
          name="value"
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            error={errors.validFrom}
            initial={initial("validFrom")}
            label="Empieza el"
            name="validFrom"
            type="date"
          />
          <TextField
            error={errors.validTo}
            initial={initial("validTo")}
            label="Termina el"
            name="validTo"
            type="date"
          />
        </div>
      </fieldset>

      <fieldset className="border-line flex flex-col gap-5 border-t pt-6">
        <legend className="text-muted mb-1 text-xs tracking-[0.1em] uppercase">
          Cómo te respondemos
        </legend>
        <TextField
          error={errors.contact}
          hint="No lo publicamos: es solo para responderte."
          initial={initial("contact")}
          label="Email o teléfono"
          name="contact"
        />
      </fieldset>

      <SubmitButton />
    </form>
  );
}
