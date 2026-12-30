"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";

import { saveRestaurantEdit } from "@/app/admin/actions";
import { LocationFields } from "@/components/location-fields";
import { useToast } from "@/components/toast";
import type { LocationCatalogOptions } from "@/lib/locations/catalog";
import type { EditRestaurantState } from "@/lib/restaurants/draft";
import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";
import type { CatalogRestaurant } from "@/lib/restaurants/repository";

const initialState: EditRestaurantState = { status: "idle" };

function SaveButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center justify-center self-start rounded-lg px-4 text-sm font-medium transition-[background-color] disabled:opacity-70"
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
  error?: string;
  placeholder: string;
  defaultValue: string;
  options?: readonly SelectOption[];
  groups?: readonly { label: string; options: readonly SelectOption[] }[];
};

// A restaurant saved before the lists existed can hold a value that is no longer
// offered. Dropping it from the <select> would silently rewrite that field the
// next time anything else is saved, so the old value is kept as an option of its
// own and stays selected until someone changes it on purpose.
function SelectField({
  id,
  name,
  label,
  hint,
  error,
  placeholder,
  defaultValue,
  options,
  groups,
}: SelectFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;
  const known =
    options?.some((option) => option.value === defaultValue) ??
    groups?.some((group) =>
      group.options.some((option) => option.value === defaultValue),
    ) ??
    false;
  const legacy = defaultValue !== "" && !known;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-ink text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <select
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
        defaultValue={defaultValue}
        id={id}
        name={name}
      >
        <option disabled value="">
          {placeholder}
        </option>
        {legacy ? <option value={defaultValue}>{defaultValue} (anterior)</option> : null}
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

// The identifier is the primary key and the public URL, so it is shown but not
// editable here.
export function EditRestaurantForm({
  restaurant,
  locations,
}: {
  restaurant: Pick<
    CatalogRestaurant,
    "id" | "name" | "account" | "category" | "cityId" | "zone" | "neighbourhood"
  >;
  locations: LocationCatalogOptions["cities"];
}) {
  const [state, action] = useActionState(saveRestaurantEdit, initialState);
  const router = useRouter();
  const toast = useToast();
  const errors = state.status === "invalid" ? state.errors : {};
  const savedKey = [
    restaurant.name,
    restaurant.category,
    restaurant.cityId,
    restaurant.zone ?? "",
    restaurant.neighbourhood ?? "",
    restaurant.account ?? "",
  ].join("\u0000");

  useEffect(() => {
    if (state.status !== "ok") return;
    toast("Cambios guardados.");
    router.refresh();
  }, [router, state, toast]);

  return (
    <form action={action} className="mt-4 flex w-full max-w-5xl flex-col gap-6" noValidate>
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
      <fieldset className="flex flex-col gap-4" key={`public-${savedKey}`}>
        <legend className="text-muted mb-1 text-[0.6875rem] font-medium tracking-[0.1em] uppercase">
          Lo que se publica
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            defaultValue={restaurant.name}
            error={errors.name}
            hint="El nombre que verá quien visite el sitio."
            id={`${restaurant.id}-name`}
            label="Nombre"
            name="name"
          />
          <SelectField
            defaultValue={restaurant.category}
            error={errors.category}
            hint="De la lista, para que el filtro público no se parta en dos."
            id={`${restaurant.id}-category`}
            label="Categoría"
            name="category"
            options={RESTAURANT_CATEGORIES}
            placeholder="Elige la categoría"
          />
        </div>
        <LocationFields
          cities={locations}
          cityId={restaurant.cityId}
          errors={{
            cityId: errors.cityId,
            zone: errors.zone,
            neighbourhood: errors.neighbourhood,
          }}
          includeCity
          neighbourhood={restaurant.neighbourhood}
          zone={restaurant.zone}
        />
      </fieldset>

      <fieldset
        className="border-line flex flex-col gap-4 border-t pt-5"
        key={`scraper-${savedKey}`}
      >
        <legend className="text-muted mb-1 text-[0.6875rem] font-medium tracking-[0.1em] uppercase">
          Cómo se vincula con el scraper
        </legend>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:items-start">
          <TextField
            defaultValue={restaurant.account ?? ""}
            error={errors.account}
            hint="La cuenta de Instagram sin el @. Es la que el ingest busca para asignarle las ofertas."
            id={`${restaurant.id}-account`}
            label="Cuenta de Instagram"
            name="account"
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-ink text-sm font-medium">Identificador</span>
            <p className="text-muted text-xs text-pretty">
              No se puede cambiar: es la dirección pública del restaurante (
              <span className="text-ink">/restaurantes/{restaurant.id}</span>).
            </p>
          </div>
        </div>
      </fieldset>

      <SaveButton />
    </form>
  );
}
