import { revalidatePath } from "next/cache";

// Every admin write invalidates the landing and the affected city tree. The
// concrete child paths are included for clients that cached a link target.
export function revalidateCity(cityId: string): void {
  revalidatePath("/");
  revalidatePath(`/${cityId}`, "layout");
  revalidatePath(`/${cityId}/proximas-ofertas`);
  revalidatePath(`/${cityId}/restaurantes`);
  revalidatePath(`/${cityId}/enviar`);
  revalidatePath(`/${cityId}/agregar-restaurante`);
}
