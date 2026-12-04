---
title: "Business emails going to spam? SPF, DKIM and DMARC for a small business"
seo_title: "Business Emails Going to Spam? SPF, DKIM and DMARC"
description: Business emails going to spam or bouncing from Outlook and Gmail? What SPF, DKIM and DMARC are, how to check yours, and why website enquiries go missing too.
date: 2026-12-03
image: img/blog/contact-form-at-phone-width-labels-and-send-button.jpg
image_alt: An enquiry form shown at phone width, with the labels What do you need, Town and The job above their fields and a large rounded Send enquiry button underneath
---

If your business emails are going to spam, or customers with Hotmail and Gmail addresses say your quotes never arrived, the cause is usually not what you wrote. It is three small records attached to your domain name, called SPF, DKIM and DMARC. They tell the receiving mail service that a message really came from you. When they are missing or wrong, Gmail and Outlook have to guess, and more and more they guess against you.

The short answer: check that your domain has one SPF record, that DKIM signing is turned on for your own domain, and that a DMARC record exists. All three live in the same place as your website's address settings, and none of them costs anything.

## Why this came up again in November

On 5 November, mail sent to Outlook.com, Hotmail, Live and MSN addresses started [bouncing for domains with no DMARC record](https://www.csoonline.com/article/4246592/microsofts-email-security-is-unexpectedly-blocking-legitimate-business-mail-2.html), and some domains that had all three records bounced as well. The rejections were not limited to big senders. [Expert Insights reported](https://expertinsights.com/?p=63817) a business of about 50 staff that could not email its own personal Outlook account.

Microsoft said on 10 November that it had [fixed the issue](https://www.csoonline.com/article/4246592/microsofts-email-security-is-unexpectedly-blocking-legitimate-business-mail-2.html), that it was linked to a change in its spam rules, and that senders did not need to change anything. So that particular bounce is over. But it showed how thin the margin is. A business without DMARC had its mail refused for days, and the owners mostly found out when a customer rang to ask where the invoice was.

The rules behind it are not going away either. Since May 2025, Outlook.com has sent mail from domains sending over 5,000 messages a day to the junk folder [unless SPF, DKIM and DMARC are in place](https://techcommunity.microsoft.com/blog/microsoft-defender-for-office-365/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730), and Microsoft has said rejection will follow. Google's [sender guidelines](https://support.google.com/a/answer/81126) already ask every sender to Gmail, however small, to use SPF or DKIM. A plumber in Orange sending twenty quotes a day is nowhere near 5,000, but the filters are built around these records, and mail without them starts from behind.

## What SPF, DKIM and DMARC actually do

You do not need to understand the technical detail, only what each one is for.

| Record | What it says | What goes wrong without it |
|---|---|---|
| SPF | Which services are allowed to send mail for your domain | Anyone can claim to be you, so filters trust your real mail less |
| DKIM | A signature on each message proving it was not changed and came from your domain | Mail arrives unsigned, or signed by your provider's name instead of yours |
| DMARC | What to do with mail that fails the other two, and where to send reports | Outlook and Gmail treat you as a sender who has not set the basics up |

## Why are my emails going to spam when I have SPF set up?

This is the most common situation I see. The domain has an SPF record, so the owner assumes email is sorted. Usually one of these is the problem.

1. **Two SPF records.** Someone added one when the website went live and someone else added another for the email provider. The SPF standard says a domain [must not have more than one](https://www.rfc-editor.org/rfc/rfc7208.html), and when it does, the check fails outright. Merge them into a single record.
2. **A service is missing from SPF.** Your mailbox is listed, but your invoicing software, booking system or newsletter tool sends mail in your name and is not. Those messages fail.
3. **Too many services.** SPF allows [no more than 10 lookups](https://www.rfc-editor.org/rfc/rfc7208.html) while it checks the record. Add enough tools and it quietly breaks for every message, not just the last one added.
4. **DKIM was never switched on for your own domain.** Microsoft 365 signs mail with your `onmicrosoft.com` address by default, and you have to add [two records to your domain](https://learn.microsoft.com/en-us/defender-office-365/email-authentication-dkim-configure) before it signs with your real name. Google Workspace has the same kind of step: you [generate a key in the admin console](https://knowledge.workspace.google.com/admin/security/set-up-dkim), add it to your domain and then start authentication. Google says it can take up to 48 hours to begin working.
5. **No DMARC record at all.** This is the one that bit people in November.

## Website enquiries that never arrive

The other place this shows up is your website's contact form. The form is filled in, the visitor sees a thank-you message, and the enquiry never reaches your inbox. Nobody tells you, because the customer thinks they have been in touch and you never knew they existed.

There are two usual causes. The first is a form set up to send the email "from" the visitor's own address, so it looks like it came straight from them. That means your website is sending mail that claims to be from a Gmail or Hotmail account it has no right to use. Google specifically asks senders [not to impersonate Gmail addresses](https://support.google.com/a/answer/81126) in the From line, and filters treat these messages as forgeries. The fix is to send from your own domain and put the visitor's address in the reply-to field, so pressing reply still goes to them.

The second cause is that the service sending the form's emails is not in your SPF record and is not signing as your domain, which is point 2 above in another form.

If your site was built a few years ago and you have never tested the form from a phone, do it today. Fill it in, then check your inbox and your spam folder. If you find it in spam, or not at all, the records are the first place to look.

## How to check your own domain

You can do most of this without logging into anything.

1. **Send yourself a test.** Email a personal Gmail address from your business account. Open it in Gmail on a computer, click More next to Reply and choose [Show original](https://support.google.com/mail/answer/29436?hl=en-GB). Look for the lines that report SPF, DKIM and DMARC, each marked pass or fail. Google's own setup guide uses the same check to [confirm DKIM is working](https://knowledge.workspace.google.com/admin/security/set-up-dkim).
2. **Check the DKIM domain.** On that same screen, the DKIM result should name your own domain, not your provider's.
3. **Repeat from every system that sends in your name.** Your invoicing software, your booking system, your website form. Each one is a separate test.
4. **Look up the DMARC record.** Any free DNS lookup tool will show whether `_dmarc.yourdomain.com.au` has a record. If it returns nothing, you do not have one.

## Setting up DMARC without breaking anything

The safe way to add DMARC is in stages. Start with a policy of `none`, which tells receiving services to report on failures but not act on them. Both [Google](https://support.google.com/a/answer/81126) and [Microsoft](https://techcommunity.microsoft.com/blog/microsoft-defender-for-office-365/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730) accept `none` as the minimum for their bulk sender rules. Read the reports for a few weeks. They show every service sending mail in your name, including the ones you forgot about. Once everything legitimate passes, tighten the policy to `quarantine`, and later to `reject`, which stops scammers sending invoices that look like yours.

Do not skip straight to `reject`. If a tool you rely on is not set up properly, its emails will simply stop arriving.

## Who should be doing this?

These records sit at your domain registrar or DNS host, next to the settings that point your domain at your website. That is why they so often fall between two people. The email provider assumes the web developer handles DNS. The web developer assumes the email provider did. If you are not sure who controls your domain at all, start with my post on [who owns your domain name](/blog/who-owns-your-domain-name.html).

Whoever builds your website should make sure the contact form sends from your own domain and passes these checks before the site goes live, because a form that sends nothing is worse than no form. Keeping the domain, its records and the certificate in order afterwards is part of [website maintenance](/services/website-maintenance.html). The same neglected settings are often behind the warnings I covered in [website not secure in Chrome](/blog/website-not-secure.html). If you only need a one-off check, the [support page](/support.html) explains casual work.

I am based in Bathurst and work with businesses across the Central West, from Lithgow and Oberon out to Mudgee, Cowra and Dubbo. If customers are telling you your emails go to spam, or your website enquiries have gone quiet, send me your domain name. I will check the records, test your form and tell you plainly what needs fixing. [Get in touch](/contact.html).
