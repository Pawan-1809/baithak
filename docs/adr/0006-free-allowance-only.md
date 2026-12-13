# 6. Free allowance only, and stop instead of spending

Date: 2026-12-13

## Context

The project runs on a student's accounts. The SFU bills per GB after 1,000 GB a month, and the owner does not want a bill, ever. He is turning auto-pay off on the account that carries it.

## Decision

The app is built to the free allowance. There is no paid tier, no second provider to fall back to, and no retry loop that could quietly spend. If the SFU refuses a session or a subscription, the room shows a plain message and stops.

## Consequences

- A demo will never cost anything: a two-person call is megabytes, and the allowance is a terabyte.
- The failure mode is a broken call, not a bill. That is the right way round for this project.
- There is no graceful degradation to a mesh if the SFU says no, because a mesh would change what the app is.
- The Gemini side has the same shape: free-tier models, and if all of them are busy the Minutes panel says so instead of retrying forever.
