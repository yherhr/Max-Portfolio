---
title: "PLC remote access: how a small plant can set it up safely"
seo_title: "PLC Remote Access: Set It Up Safely"
description: PLC remote access is under active attack in 2026. How to find out what can reach your controllers, and a safer way to set up access for staff and integrators.
date: 2026-11-30
---

PLC remote access is one of the most useful things a small plant can have. The operator can check an alarm from home at 2 am, and the integrator can fix a sequence fault without driving out from Sydney. It is also, this year, the main way attackers are getting into controllers.

The short answer: no PLC or HMI should be reachable straight from the internet. Remote access should go through one gateway or VPN that needs a second login factor, is switched on only when someone needs it, and is written down. Check for the connections nobody wrote down, especially cellular modems, and keep a clean backup of every program so you can recover if someone gets in.

## Why PLC remote access is in the news in 2026

In April 2026 the US Cybersecurity and Infrastructure Security Agency (CISA) and its partners published advisory [AA26-097A](https://www.cisa.gov/news-events/cybersecurity-advisories/aa26-097a), revised in July. It describes attackers getting into PLCs that were exposed to the internet. The listed products include Rockwell CompactLogix and Micro850, Siemens S7-1200, and Schneider BMX P34 and Modicon M340, which is one of the controllers I work on most. The advisory says other brands may be affected too.

On 30 July CISA followed up with an [alert to water utilities](https://content.govdelivery.com/accounts/USDHSCISA/bulletins/422e63c) about a sharp rise in PLC attacks. The effects it lists are ordinary and nasty: passwords changed so operators were locked out, PLCs knocked offline by changing their IP addresses, boil water notices, and plants run by hand for an extended time.

That is American water, so why should a timber mill in Oberon or a winery in Mudgee care? Because the scanning is not aimed at one country. Canada's Cyber Centre calls it an [active global campaign](https://www.cyber.gc.ca/en/news-events/cyber-threat-actors-use-artificial-intelligence-active-global-campaign-disrupt-internet-exposed-programmable-logic-controllers). Its list of the most targeted sectors includes manufacturing, food and agriculture, and commercial facilities, and it says organisations of every size are being hit. Attackers use scanning services to find exposed devices, then try weak, default or missing passwords. To that kind of search, an old modem in a small plant's cabinet looks the same as a water utility.

## How a small plant ends up exposed

Almost nobody sets out to put a PLC on the internet. It happens one convenient step at a time.

- **A modem fitted at commissioning.** The integrator puts a 4G modem in the cabinet so they can support the job remotely. The job finishes, the modem stays, and nobody on site knows it is there. The Cyber Centre points at exactly this: cellular modems or vendor connections installed during commissioning or maintenance, often undocumented, often kept long after they are needed.
- **A port forward on the office router.** Someone wanted the HMI on their phone, so a port was opened straight through to it.
- **A remote desktop tool on the SCADA PC.** Handy, and often protected by one shared password that half the staff and two former contractors know. I covered why those PCs are at risk in my [Windows 10 SCADA post](/blog/windows-10-scada-end-of-support.html).
- **Default passwords left in.** Many controllers ship with protection switched off or a factory password. If the controller can be reached, that is the only thing standing in the way.

The common thread is that nobody owns the list of ways in.

## How to find out what can reach your PLC

A first pass needs a walk around the site and a few phone calls, not a consultant.

1. **Open every control cabinet and look for modems and routers.** Anything with an antenna or a SIM card. Note the make, who installed it and who pays for the SIM.
2. **Check the office router for port forwards.** Any rule that points at a plant address is a hole straight in.
3. **List the remote access tools on every plant PC.** If nobody can say who uses one, it should come off.
4. **Ask every integrator and supplier who has supported the site** how they connect, whether that connection is still live, and who can use it. The Cyber Centre's advice is to validate these external connections with your integrators and service providers.
5. **Write it all down.** One page: each way in, who uses it, how it is protected, and who to call to shut it off.

A longer list than expected is normal. The point is that it now exists.

## A safer way to set up PLC remote access

The fixes in CISA's advisory and alert are not exotic. Taken together, for a small site, they come down to this.

| Do this | Why |
|---|---|
| Take every PLC and HMI off the public internet | If it cannot be reached, it cannot be attacked from outside |
| Route remote access through one VPN or gateway | One door that you control, instead of several you forgot |
| Require multifactor authentication on that door | A stolen or guessed password is no longer enough |
| Allow only known addresses or devices to connect | Random scanners never get to try |
| Change default passwords and turn on controller password protection | Stops the easiest attack in both advisories |
| Turn off services you do not use, such as Telnet, FTP and VNC | Fewer ways in |
| Keep offline, tested backups of every PLC program | If someone changes the password or the logic, you can put it back |

For most small plants that means a proper industrial or business-grade gateway between the plant network and everything else, with the vendor connection switched off by default. When the integrator needs in, someone on site turns it on, the job gets done, and it goes off again. Less convenient than an always-on modem, which is the point.

The backup line matters more than it looks. CISA's alert specifically tells operators to keep a known clean copy of the PLC image in case the passwords are changed. If you are not sure yours would restore, my [PLC program backup post](/blog/plc-program-backup.html) walks through what a complete one includes and how to test it.

Keep the plant network separate from the office network too. A SCADA PC should not be the same machine someone uses for email, and a laptop that browses the web should not be able to talk to the controllers.

## Remote access and the people who support your site

Most small plants rely on outside help: the original integrator, an equipment supplier, a contractor like me. The trouble starts when nobody has agreed who is responsible for the connection.

The Cyber Centre suggests settling roles with service providers, and putting maintenance, security responsibilities and liability into the service agreement. New guidance on [secure connectivity for operational technology](https://www.ncsc.gov.uk/blog-post/designing-safer-links-secure-connectivity-for-ot), published in January 2026 by the UK's National Cyber Security Centre with partners including the Australian Signals Directorate, sets out eight principles for connecting plant safely. They are written as goals rather than a checklist. The [New Zealand partner's summary](https://www.ncsc.govt.nz/protect-your-organisation/secure-connectivity-principles-for-ot/) adds that integrators should give owners the documentation to assess connectivity risk, especially on turnkey systems.

In plain terms, before anyone gets remote access, they should be able to tell you:

- how they connect, and what they can reach once connected
- whether the connection is always on or switched on per job
- whose login is used, and whether it is theirs alone
- what they change, and how you will know they changed it
- what happens to the access when the work ends

If an integrator cannot answer those, that is your answer.

## Where to start this week

Do the walk-around and write the one-page list. Unplug any modem nobody can account for, after checking with whoever installed it that nothing depends on it. Make sure you have a current backup of every controller before you change anything. Then decide on one way in and close the rest.

If the plant is also on an older controller, look at both problems together. My [PLC end of life post](/blog/plc-end-of-life.html) has the support dates for the common ranges.

I do this sort of work through my [automation service](/automation.html): auditing how a small site is connected, setting up remote access properly, and documenting it so the next person can follow it. Electrical work stays with your electrician. If you want a second pair of eyes on how your plant can be reached, [send me the details](/contact.html) and I will tell you where I would start.
