/** Aankopen: doet nu bewust niets. Vul later in met Google Play Billing. */
export const purchases = { available: false, async init() {}, async list(): Promise<never[]> { return []; }, async buy(_id: string): Promise<boolean> { return false; } };
