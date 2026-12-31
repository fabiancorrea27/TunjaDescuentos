export const ACCOUNTS_FILE_HEADER =
  "# Cuentas que el scraper recorre. Este archivo es local y está ignorado por git.";

export type AccountGroup = {
  city: string;
  accounts: string[];
};

export function normalizeAccounts(accounts: Array<string | null>): string[] {
  const handles = accounts
    .filter((account): account is string => account !== null)
    .map((account) => account.trim().replace(/^@+/, "").toLowerCase())
    .filter((account) => account !== "");

  return [...new Set(handles)].sort();
}

export function groupAccountsByCity(
  rows: Array<{ account: string | null; cityId: string }>,
): AccountGroup[] {
  const byCity = new Map<string, Array<string | null>>();

  for (const row of rows) {
    const accounts = byCity.get(row.cityId) ?? [];
    accounts.push(row.account);
    byCity.set(row.cityId, accounts);
  }

  return [...byCity.entries()]
    .map(([city, accounts]) => ({ city, accounts: normalizeAccounts(accounts) }))
    .filter((group) => group.accounts.length > 0)
    .sort((a, b) => (a.city < b.city ? -1 : a.city > b.city ? 1 : 0));
}

export function formatAccountsFile(groups: AccountGroup[]): string {
  const sections = groups.map(
    (group) => `[${group.city}]\n${group.accounts.join("\n")}`,
  );
  return `${ACCOUNTS_FILE_HEADER}\n${sections.join("\n\n")}\n`;
}
