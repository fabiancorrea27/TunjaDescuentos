"use client";

import { useActionState, useCallback } from "react";
import { useFormStatus } from "react-dom";

import { approveRestaurantAction } from "@/app/admin/actions";
import { LocationFields } from "@/components/location-fields";
import { useToast } from "@/components/toast";
import type { LocationCatalogOptions } from "@/lib/locations/catalog";
import type { CatalogRestaurant } from "@/lib/restaurants/repository";
import type { ApproveRestaurantState } from "@/lib/restaurants/draft";
import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";

const initialState: ApproveRestaurantState = { status: "idle" };

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center justify-center self-start rounded-lg px-4 text-sm font-medium transition-[background-color] disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? "Aprobando…" : "Aprobar restaurante"}
    </button>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string;
  error?: string;
};

function Field({
  id,
  name,
  label,
  hint,
  defaultValue,
  error,
}: FieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <input
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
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

type SelectOption = { value: string; label: string };

type SelectFieldProps = {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string;
  error?: string;
  placeholder: string;
  options?: readonly SelectOption[];
  groups?: readonly { label: string; options: readonly SelectOption[] }[];
};

function SelectField({
  id,
  name,
  label,
  hint,
  defaultValue,
  error,
  placeholder,
  options,
  groups,
}: SelectFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <select
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
        defaultValue={defaultValue ?? ""}
        id={id}
        name={name}
      >
        <option disabled value="">
          {placeholder}
        </option>
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {groups?.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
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

// The slug is editable here because a visitor cannot choose it: it was derived
// from the name, and it is the public URL once approved.
export function PendingRestaurantForm({
  restaurant,
  locations,
}: {
  restaurant: CatalogRestaurant;
  locations: LocationCatalogOptions["cities"];
}) {
  const toast = useToast();
  const [state, action] = useActionState(
    useCallback(
      async (
        previous: ApproveRestaurantState,
        formData: FormData,
      ): Promise<ApproveRestaurantState> => {
        const next = await approveRestaurantAction(previous, formData);
        if (next.status === "ok") {
          toast("Restaurante aprobado.");
        }
        return next;
      },
      [toast],
    ),
    initialState,
  );
  const errors = state.status === "invalid" ? state.errors : {};
  const prefix = `${restaurant.id}-pending`;

  // The action hands back what was typed, so a rejected correction survives the
  // form reset. A select only takes its default on mount, hence the key.
  const sent =
    state.status === "invalid" || state.status === "error"
      ? state.values
      : undefined;
  const attempt =
    state.status === "invalid" || state.status === "error" ? state.attempt : 0;
  const initial = (field: string, fallback: string) =>
    sent?.[field] ?? fallback;

  return (
    <form
      action={action}
      className="mt-4 flex w-full max-w-5xl flex-col gap-4"
      key={attempt}
      noValidate
    >
      {/* The slug can change, so the current one is what the row is found by. */}
      <input name="originalId" type="hidden" value={restaurant.id} />

      {state.status === "ok" ? (
        <p className="text-sm" role="status">
          Restaurante aprobado.
        </p>
      ) : null}
      {state.status === "error" ? (
        <p className="text-danger text-sm" role="alert">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field
          defaultValue={initial("name", restaurant.name)}
          error={errors.name}
          hint="El nombre que verá quien visite el sitio."
          id={`${prefix}-name`}
          label="Nombre"
          name="name"
        />
        <SelectField
          defaultValue={initial("category", restaurant.category)}
          error={errors.category}
          hint="De la lista, para que el filtro público no se parta en dos."
          id={`${prefix}-category`}
          label="Categoría"
          name="category"
          options={RESTAURANT_CATEGORIES}
          placeholder="Elige la categoría"
        />

        <Field
          defaultValue={initial("account", restaurant.account ?? "")}
          error={errors.account}
          hint="La cuenta de Instagram sin el @."
          id={`${prefix}-account`}
          label="Cuenta de Instagram"
          name="account"
        />
        <Field
          defaultValue={initial("id", restaurant.id)}
          error={errors.id}
          hint="Sale en la URL: /restaurantes/tu-identificador"
          id={`${prefix}-id`}
          label="Identificador"
          name="id"
        />
      </div>

      <LocationFields
        cities={locations}
        cityId={initial("cityId", restaurant.cityId)}
        errors={{
          cityId: errors.cityId,
          zone: errors.zone,
          neighbourhood: errors.neighbourhood,
        }}
        includeCity
        neighbourhood={initial(
          "neighbourhood",
          restaurant.neighbourhood ?? "",
        )}
        zone={initial("zone", restaurant.zone ?? "")}
      />

      <SubmitButton />
    </form>
  );
}
