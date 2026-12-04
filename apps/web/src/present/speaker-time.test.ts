import { expect, test, vi } from "vitest";
import { crossedReminder, timerReading } from "./speaker-time";

test("the clock starts on the first change and counts down through both warnings", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(1000);
    expect(timerReading(null, Date.now(), 0).text).toBe("00:00");
    expect(timerReading(null, Date.now(), 10).text).toBe("10:00");
    const start = Date.now();
    vi.advanceTimersByTime(300000);
    expect(timerReading(start, Date.now(), 0).text).toBe("05:00");
    expect(timerReading(start, Date.now(), 10).tone).toBe("warning");
    vi.advanceTimersByTime(240000);
    expect(timerReading(start, Date.now(), 10).tone).toBe("urgent");
    vi.advanceTimersByTime(65000);
    expect(timerReading(start, Date.now(), 10).text).toBe("00:00");
    expect(crossedReminder(301, 299)).toBe(true);
    expect(crossedReminder(300, 299)).toBe(false);
    expect(crossedReminder(61, 60)).toBe(true);
    expect(crossedReminder(60, 59)).toBe(false);
  } finally {
    vi.useRealTimers();
  }
});
