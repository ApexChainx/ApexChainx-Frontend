/** ApexChain Network Operations Intelligence Platform */
import { describe, expect, it } from "vitest";

import {
  evaluateIdleStatus,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_IDLE_WARNING_MS,
} from "@/lib/session-timeout";

describe("evaluateIdleStatus (#1172)", () => {
  it("stays quiet before the warning window", () => {
    const now = 1_000_000;

    expect(evaluateIdleStatus(now, now)).toEqual({
      remainingMs: SESSION_IDLE_TIMEOUT_MS,
      shouldWarn: false,
      expired: false,
    });
  });

  it("warns during the final two minutes", () => {
    const now = 1_000_000;
    const idleForWarningStart = SESSION_IDLE_TIMEOUT_MS - SESSION_IDLE_WARNING_MS - 1;

    expect(evaluateIdleStatus(now - idleForWarningStart, now)).toMatchObject({
      remainingMs: SESSION_IDLE_WARNING_MS + 1,
      shouldWarn: false,
      expired: false,
    });

    expect(
      evaluateIdleStatus(
        now - (SESSION_IDLE_TIMEOUT_MS - SESSION_IDLE_WARNING_MS),
        now,
      ),
    ).toEqual({
      remainingMs: SESSION_IDLE_WARNING_MS,
      shouldWarn: true,
      expired: false,
    });
  });

  it("expires at the timeout boundary and clamps overrun", () => {
    const now = 5_000_000;

    expect(
      evaluateIdleStatus(now - SESSION_IDLE_TIMEOUT_MS, now),
    ).toEqual({
      remainingMs: 0,
      shouldWarn: false,
      expired: true,
    });

    const overrun = evaluateIdleStatus(
      now - SESSION_IDLE_TIMEOUT_MS - 60_000,
      now,
    );
    expect(overrun.expired).toBe(true);
    expect(overrun.remainingMs).toBe(0);
  });
});
