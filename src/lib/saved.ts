/** Holds the page a visitor chose to save while they sign in or register. */
export const PENDING_SAVE = "veyloq_save";

export const pageNumber = (value: unknown) => /(?<!\d)\d{10}(?!\d)/.exec(String(value ?? ""))?.[0];
