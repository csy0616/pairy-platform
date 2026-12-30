import { expect, it } from "vitest";
import { toApiError } from "./errors";

it("저장할 자리가 없을 때를 브라우저마다 알아봄", () => {
  const quota = Object.assign(new Error(""), { name: "QuotaExceededError" });
  expect(toApiError(quota).code).toBe("STORAGE_FULL");
  expect(toApiError(new Error("Error preparing Blob/File data to be stored in object store")).code).toBe("STORAGE_FULL");
  expect(toApiError(new Error("One of the specified object stores was not found")).code).toBe("UNKNOWN");
  expect(toApiError(new Error("Failed to fetch")).code).toBe("NETWORK");
});
