"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { submitOffer } from "@/app/(public)/enviar/actions";
import type { SubmissionState } from "@/lib/offers/submission";
import type { RestaurantSummary } from "@/lib/offers/types";

const initialState: SubmissionState = { status: "idle" };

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
};

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p className="text-danger text-sm" id={id}>
      {message}
    </p>
  );
}

function TextField({ name, label, error, hint, type = "text" }: FieldProps & { type?: string }) {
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

export function SubmitForm({ restaurants }: { restaurants: RestaurantSummary[] }) {
  const [state, action] = useActionState(submitOffer, initialState);

  if (state.status === "ok") {
    return (
      <div className="border-line mt-8 border-t pt-6" role="status">
        <h2 className="text-lg font-semibold">Recibimos tu oferta</h2>
        <p className="text-muted mt-2 max-w-[60ch] text-sm text-pretty">
          La revisamos antes de publicarla. Si algo no cuadra, te escribimos al
          contacto que dejaste.
        </p>
      </div>
    );
  }

  const errors = state.status === "invalid" ? state.errors : {};

  return (
    <form action={action} className="mt-8 flex flex-col gap-8" noValidate>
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
            defaultValue=""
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
            defaultValue=""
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
          label="Valor de la oferta"
          name="value"
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            error={errors.validFrom}
            label="Empieza el"
            name="validFrom"
            type="date"
          />
          <TextField
            error={errors.validTo}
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
          label="Email o teléfono"
          name="contact"
        />
      </fieldset>

      <SubmitButton />
    </form>
  );
}
