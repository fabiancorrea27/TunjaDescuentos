import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

import { auditHistory } from "@/lib/audit/log";
import { prisma } from "@/lib/db";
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
} from "@/lib/locations/admin";
import {
  getAdminCities,
  getAdminNeighbourhoods,
  getAdminZones,
  getPublicCities,
} from "@/lib/locations/repository";
import { createRestaurant } from "@/lib/restaurants/repository";
import { resetDatabase } from "./helpers";

const actor = { id: "admin-1", email: "admin@example.com" };
const cityId = "prueba";

beforeEach(async () => {
  await resetDatabase(prisma);
});

afterEach(async () => {
  await prisma.restaurant.deleteMany({ where: { cityId } });
  await prisma.neighbourhood.deleteMany({ where: { cityId } });
  await prisma.zone.deleteMany({ where: { cityId } });
  await prisma.city.deleteMany({ where: { id: cityId } });
  await prisma.auditLog.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("initial location catalogue", () => {
  it("seeds the three cities and Tunja's zones and neighbourhoods", async () => {
    const cities = await getAdminCities();
    expect(cities.map((city) => city.id).sort()).toEqual([
      "bogota",
      "medellin",
      "tunja",
    ]);
    const tunja = cities.find((city) => city.id === "tunja");
    expect(tunja?.zones).toBe(5);
    expect(tunja?.neighbourhoods).toBe(145);
  });
});

describe("location CRUD", () => {
  it("creates, edits and archives a city with audit and city filter", async () => {
    expect(
      await createCity(
        { id: cityId, name: "Ciudad Prueba", department: "Boyacá" },
        actor,
      ),
    ).toEqual({ ok: true });
    expect((await getPublicCities()).some((city) => city.id === cityId)).toBe(
      true,
    );
    expect(
      (await getAdminCities()).find((city) => city.id === cityId)?.position,
    ).toBe(4);

    expect(
      await editCity(
        { id: cityId, name: "Ciudad Editada", department: "Boyacá" },
        actor,
      ),
    ).toEqual({ ok: true });
    const editedCity = (await getAdminCities()).find(
      (city) => city.id === cityId,
    );
    expect(editedCity?.name).toBe("Ciudad Editada");
    expect(editedCity?.position).toBe(4);

    expect(await archiveCity(cityId, actor)).toEqual({ ok: true });
    expect((await getPublicCities()).some((city) => city.id === cityId)).toBe(
      false,
    );
    expect(await unarchiveCity(cityId, actor)).toEqual({ ok: true });

    const history = await auditHistory(1, 50, cityId);
    expect(history.entries.map((entry) => entry.action).sort()).toEqual([
      "archive",
      "create",
      "edit",
      "unarchive",
    ]);
    expect(history.entries.every((entry) => entry.entity === "city")).toBe(
      true,
    );
  });

  it("creates, edits and archives zones and blocks archiving a used zone", async () => {
    await createCity(
      { id: cityId, name: "Ciudad Prueba", department: "Boyacá" },
      actor,
    );

    expect(
      await createZone(
        { cityId, slug: "centro", label: "Centro" },
        actor,
      ),
    ).toEqual({ ok: true });
    expect((await getAdminZones(cityId))[0]?.position).toBe(1);
    expect(
      await editZone({ id: `${cityId}-centro`, label: "Centro histórico" }, actor),
    ).toEqual({ ok: true });
    expect((await getAdminZones(cityId))[0]?.position).toBe(1);

    expect(
      await createNeighbourhood(
        { cityId, zone: "centro", slug: "parque", label: "Parque" },
        actor,
      ),
    ).toEqual({ ok: true });
    expect((await getAdminNeighbourhoods(cityId))[0]?.position).toBe(1);
    expect(
      await editNeighbourhood(
        { id: `${cityId}-parque`, zone: "centro", label: "El Parque" },
        actor,
      ),
    ).toEqual({ ok: true });
    expect((await getAdminNeighbourhoods(cityId))[0]?.position).toBe(1);

    await createRestaurant(
      {
        id: "prueba-restaurante",
        name: "Prueba",
        account: "",
        category: "parrilla",
        cityId,
        zone: "centro",
        neighbourhood: "parque",
      },
      actor,
    );

    const blockedZone = await archiveZone(`${cityId}-centro`, actor);
    expect(blockedZone.ok).toBe(false);
    if (!blockedZone.ok) expect(blockedZone.message).toContain("restaurante");

    const blockedNeighbourhood = await archiveNeighbourhood(`${cityId}-parque`, actor);
    expect(blockedNeighbourhood.ok).toBe(false);

    await prisma.restaurant.deleteMany({ where: { cityId } });
    expect(await archiveZone(`${cityId}-centro`, actor)).toEqual({ ok: true });
    expect(await archiveNeighbourhood(`${cityId}-parque`, actor)).toEqual({
      ok: true,
    });

    const history = await auditHistory(1, 50, cityId);
    expect(
      history.entries.filter((entry) => entry.entity === "neighbourhood").length,
    ).toBeGreaterThanOrEqual(3);
  });
});
