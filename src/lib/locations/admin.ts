import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";

export type LocationActor = {
  id: string;
  email: string;
};

export type LocationMutationResult =
  | { ok: true }
  | { ok: false; errors?: Record<string, string>; message?: string };

export type CityCreateInput = {
  id: string;
  name: string;
  department: string;
};

export type CityEditInput = {
  id: string;
  name: string;
  department: string;
};

export type ZoneCreateInput = {
  cityId: string;
  slug: string;
  label: string;
};

export type ZoneEditInput = {
  id: string;
  label: string;
};

export type NeighbourhoodCreateInput = {
  cityId: string;
  zone: string;
  slug: string;
  label: string;
};

export type NeighbourhoodEditInput = {
  id: string;
  zone: string;
  label: string;
};

function auditRow(
  actor: LocationActor,
  input: {
    action: "create" | "edit" | "archive" | "unarchive";
    entity: "city" | "zone" | "neighbourhood";
    entityId: string;
    cityId: string;
    before: object;
    after: object;
  },
) {
  return {
    id: crypto.randomUUID(),
    userId: actor.id,
    userEmail: actor.email,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    cityId: input.cityId,
    before: snapshot(input.before),
    after: snapshot(input.after),
  };
}

export async function createCity(
  input: CityCreateInput,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.city.findUnique({
    where: { id: input.id },
    select: { id: true },
  });
  if (existing !== null) {
    return {
      ok: false,
      errors: { id: "Ya existe una ciudad con ese identificador." },
    };
  }

  await prisma.$transaction(async (tx) => {
    const last = await tx.city.aggregate({ _max: { position: true } });
    const data = {
      id: input.id,
      name: input.name,
      department: input.department,
      position: (last._max.position ?? 0) + 1,
    };
    await tx.city.create({ data });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: "create",
        entity: "city",
        entityId: data.id,
        cityId: data.id,
        before: {},
        after: { ...data, archivedAt: null },
      }),
    });
  });

  return { ok: true };
}

export async function editCity(
  input: CityEditInput,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.city.findUnique({ where: { id: input.id } });
  if (existing === null) {
    return { ok: false, message: "La ciudad no existe." };
  }

  const before = {
    name: existing.name,
    department: existing.department,
    position: existing.position,
  };
  const after = {
    name: input.name,
    department: input.department,
    position: existing.position,
  };

  await prisma.$transaction(async (tx) => {
    await tx.city.update({ where: { id: input.id }, data: after });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: "edit",
        entity: "city",
        entityId: input.id,
        cityId: input.id,
        before,
        after,
      }),
    });
  });

  return { ok: true };
}

async function setCityArchived(
  id: string,
  archived: boolean,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.city.findUnique({ where: { id } });
  if (existing === null) {
    return { ok: false, message: "La ciudad no existe." };
  }

  const archivedAt = archived ? new Date() : null;

  await prisma.$transaction(async (tx) => {
    await tx.city.update({ where: { id }, data: { archivedAt } });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: archived ? "archive" : "unarchive",
        entity: "city",
        entityId: id,
        cityId: id,
        before: { archivedAt: existing.archivedAt?.toISOString() ?? null },
        after: { archivedAt: archivedAt?.toISOString() ?? null },
      }),
    });
  });

  return { ok: true };
}

export async function archiveCity(
  id: string,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  return setCityArchived(id, true, actor);
}

export async function unarchiveCity(
  id: string,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  return setCityArchived(id, false, actor);
}

export async function createZone(
  input: ZoneCreateInput,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const city = await prisma.city.findUnique({
    where: { id: input.cityId },
    select: { id: true },
  });
  if (city === null) {
    return { ok: false, errors: { cityId: "Elige una ciudad de la lista." } };
  }

  const duplicate = await prisma.zone.findFirst({
    where: { cityId: input.cityId, slug: input.slug },
    select: { id: true },
  });
  if (duplicate !== null) {
    return {
      ok: false,
      errors: { slug: "Ya existe una zona con ese identificador en la ciudad." },
    };
  }

  await prisma.$transaction(async (tx) => {
    const last = await tx.zone.aggregate({
      where: { cityId: input.cityId },
      _max: { position: true },
    });
    const data = {
      id: `${input.cityId}-${input.slug}`,
      cityId: input.cityId,
      slug: input.slug,
      label: input.label,
      position: (last._max.position ?? 0) + 1,
    };
    await tx.zone.create({ data });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: "create",
        entity: "zone",
        entityId: data.id,
        cityId: data.cityId,
        before: {},
        after: { ...data, archivedAt: null },
      }),
    });
  });

  return { ok: true };
}

export async function editZone(
  input: ZoneEditInput,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.zone.findUnique({ where: { id: input.id } });
  if (existing === null) {
    return { ok: false, message: "La zona no existe." };
  }

  const before = { label: existing.label, position: existing.position };
  const after = { label: input.label, position: existing.position };

  await prisma.$transaction(async (tx) => {
    await tx.zone.update({ where: { id: input.id }, data: after });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: "edit",
        entity: "zone",
        entityId: existing.id,
        cityId: existing.cityId,
        before,
        after,
      }),
    });
  });

  return { ok: true };
}

async function setZoneArchived(
  id: string,
  archived: boolean,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.zone.findUnique({ where: { id } });
  if (existing === null) {
    return { ok: false, message: "La zona no existe." };
  }

  if (archived) {
    const used = await prisma.restaurant.count({
      where: { cityId: existing.cityId, zone: existing.slug },
    });
    if (used > 0) {
      return {
        ok: false,
        message: `No se puede archivar: ${used} ${
          used === 1 ? "restaurante usa" : "restaurantes usan"
        } esta zona.`,
      };
    }
  }

  const archivedAt = archived ? new Date() : null;

  await prisma.$transaction(async (tx) => {
    await tx.zone.update({ where: { id }, data: { archivedAt } });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: archived ? "archive" : "unarchive",
        entity: "zone",
        entityId: existing.id,
        cityId: existing.cityId,
        before: { archivedAt: existing.archivedAt?.toISOString() ?? null },
        after: { archivedAt: archivedAt?.toISOString() ?? null },
      }),
    });
  });

  return { ok: true };
}

export async function archiveZone(
  id: string,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  return setZoneArchived(id, true, actor);
}

export async function unarchiveZone(
  id: string,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  return setZoneArchived(id, false, actor);
}

export async function createNeighbourhood(
  input: NeighbourhoodCreateInput,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const city = await prisma.city.findUnique({
    where: { id: input.cityId },
    select: { id: true },
  });
  if (city === null) {
    return { ok: false, errors: { cityId: "Elige una ciudad de la lista." } };
  }

  const zone = await prisma.zone.findFirst({
    where: { cityId: input.cityId, slug: input.zone },
    select: { id: true },
  });
  if (zone === null) {
    return { ok: false, errors: { zone: "Elige una zona de la ciudad." } };
  }

  const duplicate = await prisma.neighbourhood.findFirst({
    where: { cityId: input.cityId, slug: input.slug },
    select: { id: true },
  });
  if (duplicate !== null) {
    return {
      ok: false,
      errors: {
        slug: "Ya existe un barrio con ese identificador en la ciudad.",
      },
    };
  }

  await prisma.$transaction(async (tx) => {
    const last = await tx.neighbourhood.aggregate({
      where: { cityId: input.cityId },
      _max: { position: true },
    });
    const data = {
      id: `${input.cityId}-${input.slug}`,
      cityId: input.cityId,
      zone: input.zone,
      slug: input.slug,
      label: input.label,
      position: (last._max.position ?? 0) + 1,
    };
    await tx.neighbourhood.create({ data });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: "create",
        entity: "neighbourhood",
        entityId: data.id,
        cityId: data.cityId,
        before: {},
        after: { ...data, archivedAt: null },
      }),
    });
  });

  return { ok: true };
}

export async function editNeighbourhood(
  input: NeighbourhoodEditInput,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.neighbourhood.findUnique({
    where: { id: input.id },
  });
  if (existing === null) {
    return { ok: false, message: "El barrio no existe." };
  }

  const zone = await prisma.zone.findFirst({
    where: { cityId: existing.cityId, slug: input.zone },
    select: { id: true },
  });
  if (zone === null) {
    return { ok: false, errors: { zone: "Elige una zona de la ciudad." } };
  }

  if (input.zone !== existing.zone) {
    const used = await prisma.restaurant.count({
      where: {
        cityId: existing.cityId,
        neighbourhood: existing.slug,
      },
    });
    if (used > 0) {
      return {
        ok: false,
        message: `No se puede cambiar de zona: ${used} ${
          used === 1 ? "restaurante usa" : "restaurantes usan"
        } este barrio.`,
      };
    }
  }

  const before = {
    zone: existing.zone,
    label: existing.label,
    position: existing.position,
  };
  const after = {
    zone: input.zone,
    label: input.label,
    position: existing.position,
  };

  await prisma.$transaction(async (tx) => {
    await tx.neighbourhood.update({ where: { id: input.id }, data: after });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: "edit",
        entity: "neighbourhood",
        entityId: existing.id,
        cityId: existing.cityId,
        before,
        after,
      }),
    });
  });

  return { ok: true };
}

async function setNeighbourhoodArchived(
  id: string,
  archived: boolean,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  const existing = await prisma.neighbourhood.findUnique({ where: { id } });
  if (existing === null) {
    return { ok: false, message: "El barrio no existe." };
  }

  if (archived) {
    const used = await prisma.restaurant.count({
      where: {
        cityId: existing.cityId,
        neighbourhood: existing.slug,
      },
    });
    if (used > 0) {
      return {
        ok: false,
        message: `No se puede archivar: ${used} ${
          used === 1 ? "restaurante usa" : "restaurantes usan"
        } este barrio.`,
      };
    }
  }

  const archivedAt = archived ? new Date() : null;

  await prisma.$transaction(async (tx) => {
    await tx.neighbourhood.update({ where: { id }, data: { archivedAt } });
    await tx.auditLog.create({
      data: auditRow(actor, {
        action: archived ? "archive" : "unarchive",
        entity: "neighbourhood",
        entityId: existing.id,
        cityId: existing.cityId,
        before: { archivedAt: existing.archivedAt?.toISOString() ?? null },
        after: { archivedAt: archivedAt?.toISOString() ?? null },
      }),
    });
  });

  return { ok: true };
}

export async function archiveNeighbourhood(
  id: string,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  return setNeighbourhoodArchived(id, true, actor);
}

export async function unarchiveNeighbourhood(
  id: string,
  actor: LocationActor,
): Promise<LocationMutationResult> {
  return setNeighbourhoodArchived(id, false, actor);
}
