---
title: "Understanding Unix Epoch Timestamps and Time Zones"
description: "Learn what epoch timestamps count, why seconds and milliseconds differ, how UTC and local time interact, and how to avoid conversion bugs."
pubDate: 2026-12-01
category: "Date & time"
readingTime: "8 min read"
---

Epoch timestamps are a compact way to represent a point in time as a number. They show up in APIs, logs, databases, JWT claims, and command-line tools. Their apparent simplicity hides three separate questions: which epoch is being used, what unit the number represents, and which time zone should be used when displaying it. Most timestamp bugs come from mixing up one of these details.

## What does “Unix epoch” mean?

The Unix time convention counts seconds from 1970-01-01T00:00:00Z, where `Z` denotes UTC. A timestamp such as `1764583200` represents an instant on that timeline. Unix time is often described as seconds since the epoch, but real systems commonly use milliseconds, microseconds, or nanoseconds for additional precision.

Unix time does not store a time zone. The integer identifies an instant; a time zone is needed to render that instant as a local calendar time. If two people view the same timestamp in Toronto and Bengaluru, they can see different clock readings while referring to exactly the same instant.

## Seconds versus milliseconds

JavaScript’s `Date.now()` returns milliseconds since the epoch. Many APIs, command-line tools, databases, and token claims use seconds. Multiplying or dividing by 1,000 is a common source of errors:

```js
const nowInMilliseconds = Date.now();
const nowInSeconds = Math.floor(nowInMilliseconds / 1000);

const seconds = 1764583200;
const date = new Date(seconds * 1000);
console.log(date.toISOString());
```

When a timestamp is mistakenly passed in seconds to JavaScript’s `Date`, the resulting date is near the start of 1970. Conversely, treating a millisecond value as seconds produces a date far outside the intended range. Do not guess the unit based only on the digit count; define units in API field names, schemas, and documentation. Names such as `createdAtEpochSeconds` are verbose but remove ambiguity.

## Convert using an explicit time zone

ISO 8601 strings are often easier to inspect than raw numbers:

```js
const instant = new Date(1764583200 * 1000);
console.log(instant.toISOString()); // UTC representation
```

`toISOString()` always produces a UTC string ending in `Z`. For localized display, specify a time zone instead of relying on the machine’s current default:

```js
const formatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
console.log(formatter.format(instant));
```

Explicit zones make output reproducible across developer laptops, servers, and test environments. A timestamp without an offset, such as `2026-12-01 09:00`, is ambiguous unless its zone is defined elsewhere. Prefer an offset-bearing value such as `2026-12-01T09:00:00+05:30` or a UTC value with `Z`.

## UTC and local civil time are not interchangeable

UTC is a time standard used to express instants. A time zone is a set of regional rules that maps local clock readings to instants and can change over time due to daylight-saving or political decisions. The offset `+05:30` is not a complete replacement for the `Asia/Kolkata` time zone: an offset describes one relationship at one moment, while a named zone carries rules for dates across years.

For an event that has already occurred, store an unambiguous instant—often UTC—alongside any business context needed for display. For a future appointment such as “9:00 AM in New York next March,” preserve the intended local time and named time zone as well as the resolved instant if your application needs both. The zone rules could change before that future date.

Daylight-saving transitions create edge cases. A local time may not exist when clocks move forward, or it may happen twice when clocks move back. Applications that accept local date and time should have a defined policy for nonexistent or repeated values. For scheduling, use a timezone-aware date-time library or platform API rather than adding a fixed number of seconds and assuming it is the next local day.

## Dates are not always instants

A birthday, accounting date, or calendar day may be a date without a time zone. Turning it into midnight UTC can shift the displayed day for users in another zone. Model “date” and “instant” as different concepts: a date like `2026-12-01` is not automatically equivalent to `2026-12-01T00:00:00Z`.

Similarly, a duration is not always a calendar interval. “24 hours later” is a fixed duration of 86,400 seconds; “tomorrow at the same local time” follows the local calendar and may span 23 or 25 hours around a daylight-saving transition. Choose the operation that matches the requirement.

## Precision, leap seconds, and range

Most application timestamp systems provide more precision than they can guarantee in real-world clock accuracy. A nanosecond field does not mean the underlying clock is accurate to a nanosecond. Use monotonic clocks for measuring elapsed time, because wall clocks can be adjusted; use wall-clock timestamps for recording when an event occurred.

Traditional Unix timestamps do not model leap seconds as a normal extra second in the same way some other time standards do. Most web applications can use standard UTC timestamps without special leap-second handling, but scientific, navigation, or high-frequency systems may need a domain-specific time scale. Avoid using a timestamp type outside its documented supported range.

## Debugging conversion errors

When a time looks wrong, inspect the raw numeric value and answer these questions in order:

1. What epoch and unit does the source specify?
2. Is the value an instant, a local date-time, or a calendar date?
3. Which time zone is applied during formatting?
4. Is daylight-saving behavior relevant to this date?
5. Is precision truncated or rounded during storage or serialization?

Log timestamps in a consistent machine-readable format, ideally with `Z` or an explicit offset. Convert to a human’s local zone at the display boundary. Avoid silently assuming the server’s local time zone.

The [SortsToolStack DevTools collection](https://devtools.sortstoolstack.in) includes browser-based date and timestamp helpers for quick inspection. Enter only data appropriate for the tool and verify conversions with an explicitly chosen time zone.

## Reliable timestamp habits

Document units, exchange ISO 8601 values with offsets, and use UTC for instants where it makes sense. Keep local calendar intent and named zones when scheduling future events. Separate dates from instants, use monotonic clocks for durations, and test daylight-saving boundaries where local time matters. With those distinctions explicit, epoch timestamps become a dependable representation rather than a mysterious integer.
