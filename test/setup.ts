import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// cacheLife() only works inside a Next.js request. In tests "use cache" is a plain
// string, so functions run uncached and cacheLife does nothing.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
