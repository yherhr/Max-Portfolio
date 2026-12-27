---
title: "SCADA alarm management: how a small plant can cut nuisance alarms"
seo_title: "SCADA Alarm Management: Cut Nuisance Alarms"
description: SCADA alarm management for small plants: what a healthy alarm rate is, how to find nuisance alarms, and how to fix them without hiding real faults.
date: 2026-12-28
---

Plenty of control rooms have the same sound: an alarm horn that nobody looks up for. The alarm list scrolls, someone hits acknowledge all, and the shift carries on. That works right up until the alarm that mattered was the fortieth one on the list.

SCADA alarm management is the job of making every alarm worth answering. The short version: an alarm should only exist if an operator has to do something about it, a steady plant should raise roughly one alarm every ten minutes or fewer, and most of the noise usually comes from a small handful of tags. Find those tags, fix the cause, and the list becomes useful again.

## What counts as an alarm

The international alarm standard, ISA-18.2, defines an alarm as a signal to the operator of a malfunction, a process deviation or an abnormal condition [requiring a response](https://library.e.abb.com/public/72f20c70c7b44d889d463db81df5c38d/SCADA%20Alarm%20Management%20White%20Paper.pdf). The last part is the bit that gets ignored. A pump starting is not an alarm. A tank reaching its normal level is not an alarm. A comms flag that maintenance wants to know about next week is not an alarm for the operator either.

That does not mean the information is thrown away. It belongs in the event log or a maintenance report, where it can be read later, instead of competing for attention with a high level in a tank that is about to overflow.

## Why small plants end up with too many alarms

On the old hard-wired panels, every alarm needed a lamp, a relay and wiring, so somebody thought hard before adding one. ABB's [white paper on SCADA alarm management](https://library.e.abb.com/public/72f20c70c7b44d889d463db81df5c38d/SCADA%20Alarm%20Management%20White%20Paper.pdf) makes the point that software made alarms nearly free to configure, so it became easy to put several on every point. It also says engineers tend to leave an alarm in when they are not sure whether it matters.

Small sites follow the same pattern, plus a few habits of their own:

- **Every analogue tag got default high and low alarms** when the system was built, and nobody went back to set them properly.
- **Instruments failed or drifted** and the alarm has been active, or flicking on and off, for months.
- **Alarms were added after an incident** and never reviewed once the cause was fixed.
- **One problem raises ten alarms.** A pump trips and you get the trip, low flow, low pressure, the downstream tank level and every interlock that follows.
- **Alarms ignore plant state.** Low flow alarms on a line that has been shut down for the weekend.

A small plant often has one operator who is also doing rounds, loading trucks or answering the phone. That person has less time for a noisy alarm list than a big control room crew, not more.

## What a healthy alarm rate looks like

The main guidance comes from two documents. EEMUA 191, an industry guide first published in 1999 and now in its third edition from 2013, and ISA-18.2, published in 2009. ABB's paper notes that EEMUA 191 is a guideline rather than a mandatory standard. The international version of ISA-18.2 is IEC 62682, whose [second edition was published in December 2022](https://webstore.iec.ch/publication/65543), and Australia has adopted it without changes as [AS IEC 62682:2023](https://store.standards.org.au/product/as-iec-62682-2023).

ABB summarises the EEMUA 191 performance figures like this:

| Measure | Target |
|---|---|
| Steady alarm rate | Under 1 per 10 min |
| First 10 min of an upset | Under 10 alarms |
| Priority split | 80% low, 15% medium, 5% high |
| Standing alarms | Under 10 on average |

Standing alarms are ones left active in the list. The same paper says these are rough figures to adapt to each control room, and that more than 2,000 alarms a day per operator is common. Do the maths on that: it is well over one alarm a minute, around the clock. Nobody can answer that.

For a small plant I treat the table as a direction, not a pass mark. If your system is raising a few hundred alarms a day and you get it to a few dozen, the operators will notice the difference.

## How to find nuisance alarms

Start with data, not opinions. Your SCADA keeps an alarm history. Export a month of it, or longer if the plant has seasonal work, into a spreadsheet and count alarms by tag.

What you are looking for:

1. **The bad actors.** Yokogawa's [alarm management paper](https://www.yokogawa.com/id/library/resources/white-papers/alarm-management-the-strategy-and-process-of-striving-for-a-well-managed-operation) says most alarms come from relatively few sources, and that dealing with the top ten makes a big improvement quickly.
2. **Chattering alarms.** EEMUA 191 calls an alarm chattering when it goes in and out of alarm more than five times in 60 seconds, according to the same Yokogawa paper. These are nearly always a limit set too close to the normal operating value, or a noisy signal.
3. **Standing alarms.** Anything that has been active for days. Either the instrument is faulty, the limit is wrong, or the alarm describes a normal condition.
4. **Floods.** Ten-minute windows with a burst of alarms. Look at what started each one. That first alarm is usually the only one the operator needed.
5. **Priorities.** Count how many alarms are marked high. If it is most of them, priority means nothing.

## How to fix them without hiding real problems

This is the part that needs care. Yokogawa warns against suppressing a tag just because operators find it annoying, because a high count often has a real cause behind it. Turning an alarm off is not the same as fixing it.

For each bad actor, I ask the same questions in order:

- **Does the operator need to do anything?** If not, change it to an event or a maintenance message.
- **Is the instrument working?** A failed transmitter needs a work order, not a wider alarm limit.
- **Is the limit right?** Check it against the real operating range and what happens if it is exceeded. Many limits were guessed at commissioning.
- **Does it need a deadband or a delay?** A few percent of deadband, or a short on-delay, stops a signal hovering at the limit from chattering. The delay has to be shorter than the time the operator needs to respond.
- **Should it depend on plant state?** Suppress low flow when the pump is stopped, and process alarms on a line that is shut down, with the logic written in the PLC or SCADA so it switches back on by itself.
- **Is it a duplicate?** When one trip raises several alarms, keep the one that tells the operator what happened and make the rest follow-on events.

If your SCADA lets operators shelve an alarm, set a time limit and a reason, and review what is shelved at the start of each shift. An alarm that is shelved forever is just a deleted alarm with no paperwork.

Every change goes in writing: the tag, the old setting, the new setting and why. That record is also the start of an alarm philosophy, which is the standards' name for a short document setting out what earns an alarm on your site and what each priority means.

## Keep it from creeping back

Alarm lists get noisy again as plant changes, instruments age and new equipment arrives. ABB's paper makes the same point. Yokogawa suggests reviewing the bad actor list daily on a large site. On a small plant, a monthly look at the top ten and the standing alarms is usually enough, and it takes less than an hour once the report is set up.

If you are planning a [Citect SCADA upgrade](/blog/citect-scada-upgrade.html), clean the alarms up before you migrate, not after. And take a [backup of the PLC program](/blog/plc-program-backup.html) before any alarm logic in the controller is changed.

## Getting help with SCADA alarm management in the Central West

I am a control systems engineer in Bathurst, and alarm screens that operators can trust are part of the SCADA work on my [automation page](/automation.html). Citect SCADA and Schneider controllers are what I work on most, and my background is on the [about page](/about.html). I cover the towns on the [service areas page](/locations.html).

If your operators have stopped reading the alarm list, send me a month of alarm history and tell me what the plant does. I will tell you plainly where the noise is coming from and whether it is a job for me. [Get in touch](/contact.html).
