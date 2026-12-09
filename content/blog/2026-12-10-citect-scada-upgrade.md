---
title: "Citect SCADA upgrade: moving an older system to AVEVA Plant SCADA 2026"
seo_title: "Citect SCADA Upgrade to AVEVA Plant SCADA 2026"
description: A Citect SCADA upgrade explained for small plants. Which old versions can go straight to Plant SCADA 2026, what was removed, licensing, and how to plan it.
date: 2026-12-10
---

A Citect SCADA upgrade is one of those jobs that gets put off for years. The system works, the operators know it, and nobody wants to touch the PC that runs the plant. Then Windows needs replacing, a licence key dies or a security advisory lands, and suddenly the version number matters a great deal.

The short answer: almost any Citect project from version 5.21 onwards can be upgraded straight to AVEVA Plant SCADA 2026, as long as you can shut the system down while you do it. Keeping the plant running during the upgrade is only possible from Plant SCADA 2023 or 2023 R2 with redundant servers. You also need a current support agreement or a paid licence upgrade, and you need to check your project for features that 2026 has removed.

## Citect and Plant SCADA are the same product

Citect started in Sydney in 1973 and was [bought by Schneider Electric in 2006](https://en.wikipedia.org/wiki/Citect). It now sits with AVEVA, and with version 2020 R2 it was [renamed AVEVA Plant SCADA](https://www.aveva.com/en/perspectives/blog/citect-scada-becomes-aveva-plant-scada/). If your screens still say Citect or Vijeo Citect, you are on an older release of the same line. The project files, Cicode and the `Citect.ini` file all carry across, which is why an upgrade is usually possible without a rebuild.

## Can my Citect version be upgraded directly?

AVEVA's [upgrade path page](https://docs.aveva.com/bundle/plant-scada-2026/page/1037400.html) for Plant SCADA 2026 sets out two routes.

| Method | Direct from | Plant keeps running? |
|---|---|---|
| Offline | Citect 5.21 or later | No |
| Online | Plant SCADA 2023 or 2023 R2 | Yes |

The online method also needs [at least one pair of redundant servers](https://docs.aveva.com/bundle/plant-scada-2026/page/1037399.html). A site with a single SCADA server cannot use the online method, whatever version it runs. For that site, the real question is how long the plant can run without SCADA, and whether operators can run it from local panels while the work is done.

If you want an online upgrade from something older than 2023, AVEVA says you first move to 2023 or 2023 R2 as a stepping stone. For either method, you apply the latest update to your current version first, upgrade, then apply the latest 2026 updates.

## What was removed in Plant SCADA 2026

This is where upgrades come unstuck. The [Plant SCADA 2026 release notes](https://docs.aveva.com/bundle/plant-scada-2026/page/1594906.html) list several things that are gone:

- **AVEVA Industrial Graphics.** Removed from 2026 and later. AVEVA recommends that anyone using it stops, and decommissions any Industrial Graphics web servers. If your project includes `IndustrialGraphics_Include`, the studio will ask to remove it.
- **Some graphics file formats.** AutoCAD `.dxf`, encapsulated PostScript `.eps` and WordPerfect `.wpg` images are no longer supported. Old pages built from imported drawings are worth checking.
- **Cicode functions.** `UserCreate` has been removed in favour of `UserCreateByRole`, and the Fuzzy Logic functions are obsolete. A project that calls them will need code changes before it compiles.
- **Open Factory Server.** No longer on the install media. It is still available from Schneider Electric, and the release notes give its end of sale as December 2027.
- **Automatic update notices.** The Schneider Electric Software Update tool is no longer installed, so nobody gets told when a patch is out. Someone has to check.

Earlier releases removed things too. The [preparation page](https://docs.aveva.com/bundle/plant-scada-2026/page/1528106.html) notes that the Floating License Manager has not been supported since 2023, and that projects built on the `CSV_Include` template need separate handling from 2023 R2.

Two changes in 2026 are good news but need planning. Communications between runtime processes are now encrypted by default, which needs a System Management Server set up and the Runtime Manager running as a service. And user passwords use a stronger hashing method, which AVEVA says the Historian Plant SCADA Connector version 4.0 or earlier cannot work with. If your SCADA feeds a historian, check that connector before you change passwords.

## Licensing and support agreements

AVEVA is plain about this: to upgrade you need [a valid support agreement or a purchased licence upgrade](https://docs.aveva.com/bundle/plant-scada-2026/page/1528106.html). Support agreements often lapse quietly on a system that has run well for years. Find out where yours stands before you plan anything else, because it decides the budget.

AVEVA also recommends updating the licence key on production machines before you update any projects. An updated key still licenses the previous version, so the plant keeps running on the old software while the new one is prepared.

## Why not just leave it alone?

Two reasons: Windows and security.

Plant SCADA 2026 runs on a [specific list of operating systems](https://docs.aveva.com/bundle/plant-scada-2026/page/1037364.html): Windows 11 LTSC 2024, 25H2 and 24H2, and Windows Server 2025, 2022 and 2019, all 64-bit. Windows 10 is not on it, and Microsoft's own page says Windows 10 [reached end of support on 14 October 2025](https://www.microsoft.com/en-au/windows/end-of-support). My [Windows 10 SCADA post](/blog/windows-10-scada-end-of-support.html) covers the dates for the editions found on plant PCs. An old Citect release on an old Windows PC tends to fail as a pair, and a replacement PC will come with a Windows that old Citect may not support.

On security, the US Cybersecurity and Infrastructure Security Agency published advisory [ICSA-23-073-04](https://www.cisa.gov/news-events/ics-advisories/icsa-23-073-04) in March 2023 for a Plant SCADA flaw rated 9.8 out of 10. It let an unauthenticated remote user read data, cause a denial of service and tamper with alarm states. It affected Plant SCADA 2020 R2 Update 10 and everything before it. The fix was to move to 2023 Update 1 or later, or 2020 R2 Update 11 or later. No patch was listed for anything older. If anything can reach that SCADA PC from outside the plant, read my post on [PLC remote access](/blog/plc-remote-access.html) as well.

## How I would plan a Citect SCADA upgrade

The order matters more than the speed. For a small site with one server and a couple of clients:

1. **Record what you have.** The exact version from the About screen, the patch level, the licence key details, every PC that runs SCADA and what it does.
2. **Back it all up.** AVEVA's list goes well beyond the project file: the `.ctz` project backup with subdirectories and configuration files ticked, `Citect.ini`, the alarm database, trend files, report code, Process Analyst views, custom ActiveX controls and any specialty drivers. My [PLC program backup post](/blog/plc-program-backup.html) covers the same idea for controllers. A backup is only proven when it restores.
3. **Check the support agreement and licence.** Before any money is spent on hardware.
4. **Check the project against the removed features.** Industrial Graphics, old image formats, removed Cicode functions, the historian connector and any OPC servers.
5. **Build the new system on the bench.** A new PC with a supported Windows, Plant SCADA 2026 and the restored project. Run AVEVA's Project Migration Tool, compile, fix the errors and test comms to the controllers.
6. **Change over in a planned shutdown.** Keep the old PC intact and ready to put back until the new one has run through a full production cycle.
7. **Write it down.** What changed, where the backups are, the new licence details and who to call.

That is the same approach I take on any live plant change, set out on my [automation page](/automation.html): back up first, write down the change, test off the plant, commission with the operators and leave it documented.

## Getting a Citect upgrade done in the Central West

I am a control systems engineer based in Bathurst, and Citect SCADA is one of the platforms I work on most. My background is on the [about page](/about.html) and the towns I cover are on the [service areas page](/locations.html). I take on the smaller SCADA jobs that a big integrator puts at the bottom of the pile. Anything that needs an electrical licence stays with your electrician.

If you are not sure where your system stands, send me the version from the About screen, the Windows edition on each SCADA PC and what the plant does. I will tell you plainly whether it can go straight to 2026, what is likely to need fixing and whether it is a job for me. [Get in touch](/contact.html).
