---
title: "Cron Expression Syntax: A Practical Guide with Examples"
description: "Understand cron fields, wildcards, ranges, steps, weekday quirks, time zones, and reliable ways to test scheduled jobs."
pubDate: 2026-12-05
category: "Developer workflows"
readingTime: "8 min read"
---

Cron expressions describe recurring schedules in a compact form. They appear in Unix-like systems, CI pipelines, cloud schedulers, and application frameworks, but the exact grammar is not identical everywhere. A five-field Linux crontab expression can mean something different from a six-field scheduler that includes seconds. This guide explains the common format, shows useful examples, and highlights the details that cause missed or unexpectedly frequent jobs.

## The standard five fields

A traditional user crontab has five schedule fields followed by the command:

```text
minute hour day-of-month month day-of-week command
```

The fields are separated by spaces. The usual value ranges are:

| Field | Allowed values | Meaning |
|---|---:|---|
| Minute | `0–59` | Minute within the hour |
| Hour | `0–23` | Hour of the day |
| Day of month | `1–31` | Calendar day |
| Month | `1–12` | Month |
| Day of week | `0–7` | Sunday is commonly `0` or `7`; other days run Monday–Saturday |

For example, `30 9 * * 1-5` runs at 09:30 on weekdays in the scheduler’s configured time zone. The `*` means every permitted value for that field.

## Wildcards, lists, ranges, and steps

Most cron implementations support a small set of readable operators:

- `*` means every value in the field.
- `5,20,45` means the listed values.
- `9-17` means every value from 9 through 17, inclusive.
- `*/15` means every 15th value, starting from the field’s base (for minutes, usually minute 0).
- `1-10/2` means every second value in the range: 1, 3, 5, 7, and 9.

Examples:

```text
*/10 * * * *       Every ten minutes
0 8,12,16 * * *    At 08:00, 12:00, and 16:00 each day
15 2 1 * *         At 02:15 on the first day of each month
0 9 * 1-5 *        At 09:00 every day from January through May
```

The step expression is not an interval timer that begins when your job is created. `*/10` in the minute field selects minutes 0, 10, 20, 30, 40, and 50 of each hour. A job that takes 17 minutes can overlap its next scheduled run unless the application prevents concurrent execution.

## The day-of-month and weekday trap

The two day fields have special behavior in many traditional cron implementations. If both day-of-month and day-of-week are restricted (not `*`), cron often runs when either field matches, rather than requiring both. Consider:

```text
0 9 1 * 1
```

In common Vixie cron behavior, this runs at 09:00 on the first day of each month and every Monday—not only when the first day is Monday. Some schedulers define this differently or offer a separate syntax for “and” behavior. Always check the target scheduler’s documentation.

When one field is a wildcard, the other generally controls the day selection. Thus `0 9 * * 1` is the familiar weekday-only schedule on many Unix systems. Avoid compact expressions whose meaning depends on an assumption the platform does not guarantee.

## Six-field and other scheduler formats

Some schedulers add a seconds field, creating a six-field format:

```text
second minute hour day-of-month month day-of-week
```

A five-field expression copied into a six-field system may be rejected or interpreted incorrectly. Some products also allow a year field, named months, `?`, `L`, `W`, or `#` for special calendar rules. These extensions are not portable POSIX cron syntax. A cloud scheduler may instead use a wrapper such as `cron(...)`, or use a different calendar expression format altogether.

Before copying a schedule, identify the exact destination: Linux crontab, a Node or Java library, a Kubernetes CronJob, a managed cloud scheduler, or a CI system. Check whether it expects seconds, whether weekdays begin with Sunday or Monday, how it interprets `?`, and which time zone it uses. The [Cron expression reference in SortsToolStack DevTools](https://devtools.sortstoolstack.in) can help inspect schedules during development; confirm behavior against the runtime that will execute the job.

## Time zones and daylight saving time

“Run at 09:00” is incomplete unless the time zone is known. A host may use UTC while a developer assumes local time. If the scheduler supports explicit time zones, configure one deliberately and document it. If not, schedule in UTC and convert the desired local time with daylight-saving transitions in mind.

Local clock schedules can encounter a spring-forward time that never occurs and an autumn time that occurs twice. Implementations differ in how they handle these cases. If a financial, compliance, or business deadline depends on exact instants, consider scheduling in UTC and handling the business calendar in application logic instead of relying on an ambiguous local-time rule.

Also decide what should happen when a scheduled run is missed because the service was down. Cron itself is not a durable job queue: traditional cron generally starts future jobs, but does not automatically replay every missed occurrence. Use a scheduler with catch-up semantics or store the last successful run when missed work must be recovered.

## Test the schedule and the command

Testing only the expression is not enough. Validate the expression using the same library or scheduler version as production, and check several upcoming run times. Then test the command itself with the same user, environment, working directory, and permissions used by the scheduler.

Cron jobs often have a smaller environment than an interactive shell. Use absolute paths where practical, set required environment variables explicitly, redirect output to a managed log destination, and ensure failures reach monitoring. For a Unix crontab, a command might look like:

```text
15 3 * * * /usr/local/bin/node /srv/jobs/rebuild-index.js >> /var/log/rebuild-index.log 2>&1
```

This redirects standard output and errors, but it does not rotate the file automatically. Configure log rotation or send logs to your platform’s logging service. If a job can overlap, use an application-level lock, a scheduler concurrency setting, or a durable queue rather than assuming the previous invocation completed.

## Common mistakes checklist

1. **Using the wrong number of fields.** Confirm five versus six fields before deploying.
2. **Assuming the host time zone.** Check actual runtime configuration and write down the intended zone.
3. **Misreading `*/n`.** It selects field values; it does not wait `n` minutes after job completion.
4. **Forgetting day-field semantics.** Test schedules that restrict both day-of-month and weekday.
5. **Ignoring execution context.** Test PATH, permissions, environment, and working directory.
6. **Expecting retries or catch-up.** Add retry and missed-run behavior explicitly when required.
7. **Ignoring duration.** Monitor job runtime and guard against overlapping executions.

Cron is intentionally terse. Keep a plain-language description beside important expressions, store schedule definitions with the application where possible, and verify the actual next-run times after configuration changes. Doing these checks turns a five-field string from a mysterious production dependency into a schedule your team can reason about.
