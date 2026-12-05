import { describe, expect, it } from "vitest";
import {
  createLibraryItemInputSchema,
  filterLibraryItems,
  type LibraryItem,
} from "./model";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const BASE_MS = Date.UTC(2026, 11, 5, 10, 0, 0);

describe("study library model & filter", () => {
  it("validates note and URL resource inputs", () => {
    expect(
      createLibraryItemInputSchema.safeParse({
        itemType: "book",
        title: "First Aid USMLE Step 1",
        subjectName: "General",
        resourceUrl: null,
        storagePath: null,
        fileName: null,
        mimeType: null,
        fileSizeBytes: null,
      }).success,
    ).toBe(true);

    expect(
      createLibraryItemInputSchema.safeParse({
        itemType: "link",
        title: "Bad link",
        resourceUrl: "ftp://invalid.local",
      }).success,
    ).toBe(false);
  });

  it("filters library items by type and search query", () => {
    const items: LibraryItem[] = [
      {
        id: "77777777-7777-4777-8777-777777777701",
        ownerUserId: USER_ID,
        planId: null,
        itemType: "note",
        title: "Brachial plexus summary",
        subjectName: "Anatomy",
        contentText: "Roots trunks divisions cords branches",
        resourceUrl: null,
        storagePath: null,
        fileName: null,
        mimeType: null,
        fileSizeBytes: null,
        createdAtMs: BASE_MS,
        updatedAtMs: BASE_MS,
      },
      {
        id: "77777777-7777-4777-8777-777777777702",
        ownerUserId: USER_ID,
        planId: null,
        itemType: "book",
        title: "Pathoma Chapters 1-3",
        subjectName: "Pathology",
        contentText: null,
        resourceUrl: null,
        storagePath: null,
        fileName: null,
        mimeType: null,
        fileSizeBytes: null,
        createdAtMs: BASE_MS,
        updatedAtMs: BASE_MS,
      },
    ];

    expect(filterLibraryItems(items, "brachial", "all")).toHaveLength(1);
    expect(filterLibraryItems(items, "", "book")).toHaveLength(1);
    expect(filterLibraryItems(items, "pathoma", "note")).toHaveLength(0);
  });
});
