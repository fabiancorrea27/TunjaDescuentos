"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { saveRestaurantEdit } from "@/app/admin/actions";
import type { EditRestaurantState } from "@/lib/restaurants/draft";
import type { CatalogRestaurant } from "@/lib/restaurants/repository";

const initialState: EditRestaurantState = { status: "idle" };

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Guardando…" : "Guardar cambios"}
    </button>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultValue: string;
  error?: string;
};

function TextField({ id, name, label, hint, defaultValue, error }: FieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 rounded-lg border px-3 text-base"
        defaultValue={defaultValue}
        id={id}
        name={name}
        type="text"
      />
      {hint ? (
        <p className="text-muted text-xs" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="text-danger text-sm" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

// The identifier is the primary key and the public URL, so it is shown but not
// editable here.
export function EditRestaurantForm({
  restaurant,
}: {
  restaurant: Pick<CatalogRestaurant, "id" | "name" | "account" | "category" | "zone">;
}) {
  const [state, action] = useActionState(saveRestaurantEdit, initialState);
  const errors = state.status === "invalid" ? state.errors : {};

  return (
    <form action={action} className="mt-4 flex flex-col gap-6" noValidate>
      <input name="id" type="hidden" value={restaurant.id} />

      {state.status === "ok" ? (
        <p className="text-sm" role="status">
          Cambios guardados.
        </p>
      ) : null}
      {state.status === "error" ? (
        <p className="text-danger text-sm" role="alert">
          {state.message}
        </p>
      ) : null}

      {/* Two groups split by a rule, as in the offer form: what a visitor reads,
          then how the scraper finds it. No rule above the first group because the
          disclosure this form sits inside already draws one. */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-muted mb-1 text-[0.625rem] tracking-[0.1em] uppercase">
          Lo que se publica
        </legend>

        <TextField
          defaultValue={restaurant.name}
          error={errors.name}
          hint="El nombre que verá quien visite el sitio."
          id={`${restaurant.id}-name`}
          label="Nombre"
          name="name"
        />
        <TextField
          defaultValue={restaurant.category}
          error={errors.category}
          hint="Por ejemplo: parrilla, cafetería, postres."
          id={`${restaurant.id}-category`}
          label="Categoría"
          name="category"
        />
        <TextField
          defaultValue={restaurant.zone ?? ""}
          error={errors.zone}
          hint="Opcional. Por ejemplo: Centro, Norte, UPTC."
          id={`${restaurant.id}-zone`}
          label="Zona"
          name="zone"
        />
      </fieldset>

      <fieldset className="border-line flex flex-col gap-4 border-t pt-5">
        <legend className="text-muted mb-1 text-[0.625rem] tracking-[0.1em] uppercase">
          Cómo se vincula con el scraper
        </legend>

        <TextField
          defaultValue={restaurant.account ?? ""}
          error={errors.account}
          hint="La cuenta de Instagram sin el @. Es la que el ingest busca para asignarle las ofertas."
          id={`${restaurant.id}-account`}
          label="Cuenta de Instagram"
          name="account"
        />
        <p className="text-muted text-xs">
          El identificador no se puede cambiar: es la dirección pública del
          restaurante (<span className="text-ink">/restaurantes/{restaurant.id}</span>).
        </p>
      </fieldset>

      <SaveButton />
    </form>
  );
}
