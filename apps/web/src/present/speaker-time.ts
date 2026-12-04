export function timerReading(
  start: number | null,
  now: number,
  minutes: number,
) {
  const elapsed =
    start === null ? 0 : Math.max(0, Math.floor((now - start) / 1000));
  const seconds = minutes ? Math.max(0, minutes * 60 - elapsed) : elapsed;
  const tone =
    !minutes || start === null
      ? "normal"
      : seconds <= 60
        ? "urgent"
        : seconds <= 300
          ? "warning"
          : "normal";
  const digits = (n: number) => String(n).padStart(2, "0");
  return {
    seconds,
    tone,
    text: digits(Math.floor(seconds / 60)) + ":" + digits(seconds % 60),
  };
}

export function crossedReminder(before: number, after: number) {
  return [300, 60].some((limit) => before > limit && after <= limit);
}
