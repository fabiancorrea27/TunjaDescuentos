export async function readOrUnavailable<T>(
  read: () => Promise<T>,
): Promise<T | null> {
  try {
    return await read();
  } catch (error) {
    console.error("offer read failed", error);
    return null;
  }
}
