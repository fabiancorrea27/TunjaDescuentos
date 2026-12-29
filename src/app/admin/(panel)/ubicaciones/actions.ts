"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  ADMIN_HISTORY_PATH,
  ADMIN_LOCATIONS_PATH,
  ADMIN_LOGIN_PATH,
  ADMIN_RESTAURANTS_PATH,
} from "@/lib/auth/admin-access";
import { getAdminSession } from "@/lib/auth/session";
import {
  archiveCity,
  archiveNeighbourhood,
  archiveZone,
  createCity,
  createNeighbourhood,
  createZone,
  editCity,
  editNeighbourhood,
  editZone,
  unarchiveCity,
  unarchiveNeighbourhood,
  unarchiveZone,
} from "@/lib/locations/admin";
import {
  cityCreateSchema,
  cityEditSchema,
  neighbourhoodCreateSchema,
  neighbourhoodEditSchema,
  type LocationFormState,
  zoneCreateSchema,
  zoneEditSchema,
} from "@/lib/locations/catalog";
import { errorFields, logEvent } from "@/lib/log";
import { fieldErrors } from "@/lib/offers/submission";
import { revalidateCity } from "@/lib/revalidate";

function revalidateCatalog(cityId: string): void {
  revalidatePath(ADMIN_LOCATIONS_PATH);
  revalidatePath(ADMIN_RESTAURANTS_PATH);
  revalidatePath(ADMIN_HISTORY_PATH);
  revalidateCity(cityId);
}

async function requireSession() {
  const session = await getAdminSession();
  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }
  return { id: session.user.id, email: session.user.email };
}

export async function createCityAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const parsed = cityCreateSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    department: formData.get("department"),
  });
  if (!parsed.success) {
    return {
      status: "invalid",
      errors: fieldErrors(parsed.error.issues),
    };
  }

  try {
    const result = await createCity(parsed.data, actor);
    if (!result.ok) {
      return result.errors
        ? { status: "invalid", errors: result.errors }
        : { status: "error", message: result.message ?? "No se pudo crear." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.city_create.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo crear la ciudad." };
  }

  revalidateCatalog(parsed.data.id);
  return { status: "ok" };
}

export async function saveCityEditAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const parsed = cityEditSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    department: formData.get("department"),
  });
  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    const result = await editCity(parsed.data, actor);
    if (!result.ok) {
      return result.errors
        ? { status: "invalid", errors: result.errors }
        : { status: "error", message: result.message ?? "No se pudo guardar." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.city_edit.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo guardar la ciudad." };
  }

  revalidateCatalog(parsed.data.id);
  return { status: "ok" };
}

async function cityArchive(
  formData: FormData,
  archived: boolean,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const cityId = cityEditSchema.shape.id.safeParse(formData.get("id"));
  if (!cityId.success) {
    return { status: "error", message: "No sabemos qué ciudad cambiar." };
  }

  try {
    const result = archived
      ? await archiveCity(cityId.data, actor)
      : await unarchiveCity(cityId.data, actor);
    if (!result.ok) {
      return { status: "error", message: result.message ?? "No se pudo cambiar." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.city_archive.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo cambiar la ciudad." };
  }

  revalidateCatalog(cityId.data);
  return { status: "ok" };
}

export async function archiveCityAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  return cityArchive(formData, true);
}

export async function unarchiveCityAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  return cityArchive(formData, false);
}

export async function createZoneAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const parsed = zoneCreateSchema.safeParse({
    cityId: formData.get("cityId"),
    slug: formData.get("slug"),
    label: formData.get("label"),
  });
  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    const result = await createZone(parsed.data, actor);
    if (!result.ok) {
      return result.errors
        ? { status: "invalid", errors: result.errors }
        : { status: "error", message: result.message ?? "No se pudo crear." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.zone_create.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo crear la zona." };
  }

  revalidateCatalog(parsed.data.cityId);
  return { status: "ok" };
}

export async function saveZoneEditAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const parsed = zoneEditSchema.safeParse({
    id: formData.get("id"),
    label: formData.get("label"),
  });
  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }
  const cityId = cityEditSchema.shape.id.safeParse(formData.get("cityId"));
  if (!cityId.success) {
    return { status: "error", message: "No sabemos a qué ciudad pertenece." };
  }

  try {
    const result = await editZone(parsed.data, actor);
    if (!result.ok) {
      return result.errors
        ? { status: "invalid", errors: result.errors }
        : { status: "error", message: result.message ?? "No se pudo guardar." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.zone_edit.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo guardar la zona." };
  }

  revalidateCatalog(cityId.data);
  return { status: "ok" };
}

async function zoneArchive(
  formData: FormData,
  archived: boolean,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const id = cityEditSchema.shape.id.safeParse(formData.get("id"));
  const cityId = cityEditSchema.shape.id.safeParse(formData.get("cityId"));
  if (!id.success || !cityId.success) {
    return { status: "error", message: "No sabemos qué zona cambiar." };
  }

  try {
    const result = archived
      ? await archiveZone(id.data, actor)
      : await unarchiveZone(id.data, actor);
    if (!result.ok) {
      return { status: "error", message: result.message ?? "No se pudo cambiar." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.zone_archive.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo cambiar la zona." };
  }

  revalidateCatalog(cityId.data);
  return { status: "ok" };
}

export async function archiveZoneAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  return zoneArchive(formData, true);
}

export async function unarchiveZoneAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  return zoneArchive(formData, false);
}

export async function createNeighbourhoodAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const parsed = neighbourhoodCreateSchema.safeParse({
    cityId: formData.get("cityId"),
    zone: formData.get("zone"),
    slug: formData.get("slug"),
    label: formData.get("label"),
  });
  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }

  try {
    const result = await createNeighbourhood(parsed.data, actor);
    if (!result.ok) {
      return result.errors
        ? { status: "invalid", errors: result.errors }
        : { status: "error", message: result.message ?? "No se pudo crear." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.neighbourhood_create.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo crear el barrio." };
  }

  revalidateCatalog(parsed.data.cityId);
  return { status: "ok" };
}

export async function saveNeighbourhoodEditAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const parsed = neighbourhoodEditSchema.safeParse({
    id: formData.get("id"),
    zone: formData.get("zone"),
    label: formData.get("label"),
  });
  if (!parsed.success) {
    return { status: "invalid", errors: fieldErrors(parsed.error.issues) };
  }
  const cityId = cityEditSchema.shape.id.safeParse(formData.get("cityId"));
  if (!cityId.success) {
    return { status: "error", message: "No sabemos a qué ciudad pertenece." };
  }

  try {
    const result = await editNeighbourhood(parsed.data, actor);
    if (!result.ok) {
      return result.errors
        ? { status: "invalid", errors: result.errors }
        : { status: "error", message: result.message ?? "No se pudo guardar." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.neighbourhood_edit.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo guardar el barrio." };
  }

  revalidateCatalog(cityId.data);
  return { status: "ok" };
}

async function neighbourhoodArchive(
  formData: FormData,
  archived: boolean,
): Promise<LocationFormState> {
  const actor = await requireSession();
  const id = cityEditSchema.shape.id.safeParse(formData.get("id"));
  const cityId = cityEditSchema.shape.id.safeParse(formData.get("cityId"));
  if (!id.success || !cityId.success) {
    return { status: "error", message: "No sabemos qué barrio cambiar." };
  }

  try {
    const result = archived
      ? await archiveNeighbourhood(id.data, actor)
      : await unarchiveNeighbourhood(id.data, actor);
    if (!result.ok) {
      return { status: "error", message: result.message ?? "No se pudo cambiar." };
    }
  } catch (error) {
    Sentry.captureException(error);
    logEvent("error", "location.neighbourhood_archive.failed", {
      error: errorFields(error),
    });
    return { status: "error", message: "No se pudo cambiar el barrio." };
  }

  revalidateCatalog(cityId.data);
  return { status: "ok" };
}

export async function archiveNeighbourhoodAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  return neighbourhoodArchive(formData, true);
}

export async function unarchiveNeighbourhoodAction(
  _previous: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  return neighbourhoodArchive(formData, false);
}
