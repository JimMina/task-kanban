import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { BoardSkeleton } from "@/components/board-skeleton";

afterEach(() => {
  cleanup();
});

test("読み込み中であることを示す status として表示され、文字のメッセージは出ない", () => {
  render(<BoardSkeleton />);

  const status = screen.getByRole("status", { name: "読み込み中" });
  expect(status.textContent).toBe("");
});
