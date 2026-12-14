import { getAdminSession } from "@/lib/auth/session";
import { readOrUnavailable } from "@/lib/offers/read";
import { formatAccountsFile } from "@/lib/restaurants/accounts";
import { getScraperAccounts } from "@/lib/restaurants/repository";

export async function GET() {
  if ((await getAdminSession()) === null) {
    return new Response("No autorizado", { status: 401 });
  }

  const accounts = await readOrUnavailable(getScraperAccounts);

  if (accounts === null) {
    return new Response("No se pudieron leer las cuentas.", { status: 503 });
  }

  if (accounts.length === 0) {
    return new Response("No hay cuentas aprobadas para descargar.", {
      status: 409,
    });
  }

  return new Response(formatAccountsFile(accounts), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": 'attachment; filename="accounts.local.txt"',
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
