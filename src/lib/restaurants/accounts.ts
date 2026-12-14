export const ACCOUNTS_FILE_HEADER =
  "# Cuentas que el scraper recorre. Este archivo es local y está ignorado por git.";

export function formatAccountsFile(accounts: string[]): string {
  return `${ACCOUNTS_FILE_HEADER}\n${accounts.join("\n")}\n`;
}

export function normalizeAccounts(accounts: Array<string | null>): string[] {
  const handles = accounts
    .filter((account): account is string => account !== null)
    .map((account) => account.trim().replace(/^@+/, "").toLowerCase())
    .filter((account) => account !== "");

  return [...new Set(handles)].sort();
}
