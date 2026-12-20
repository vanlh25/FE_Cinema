import { act, render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CameraScanner } from "./CameraScanner";

const scanner = vi.hoisted(() => ({
  callback: undefined as
    ((result: { getText: () => string }) => void) | undefined,
  stop: vi.fn(),
}));
vi.mock("@zxing/browser", () => ({
  BrowserQRCodeReader: class {
    decodeFromConstraints(
      _constraints: unknown,
      _video: unknown,
      callback: typeof scanner.callback,
    ) {
      scanner.callback = callback;
      return Promise.resolve({ stop: scanner.stop });
    }
  },
}));

it("chỉ nhận một mã và dừng camera khi rời màn hình", async () => {
  const onScan = vi.fn();
  const view = render(<CameraScanner onScan={onScan} onClose={vi.fn()} />);
  await waitFor(() => expect(scanner.callback).toBeDefined());
  act(() => {
    scanner.callback?.({ getText: () => "TKT-TEST" });
    scanner.callback?.({ getText: () => "TKT-TEST" });
  });
  expect(onScan).toHaveBeenCalledTimes(1);
  view.unmount();
  expect(scanner.stop).toHaveBeenCalledTimes(1);
});
