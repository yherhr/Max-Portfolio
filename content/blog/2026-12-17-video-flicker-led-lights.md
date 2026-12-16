---
title: "Video flickering under LED lights? Why it happens in Australia and how to fix it"
seo_title: "Video Flickering Under LED Lights? The 50 Hz Fix"
description: Video flickering under LED lights in your shop, gym or workshop? Why Australian power causes it, the phone settings that fix it, and when to blame the lights.
date: 2026-12-17
image: img/blog/red-holden-under-led-hex-ceiling-lights.jpg
image_alt: A red classic Holden sedan on a polished floor in a dark detailing bay, lit by a cluster of hexagonal LED ceiling lights and tall LED wall panels
---

Video flickering under LED lights is one of the most common problems I see in footage businesses shoot themselves. The clip looks fine on the screen while you record, then plays back with dark bands rolling up the frame or a pulse in the brightness. It happens in gyms, shops, workshops and offices, anywhere the lights run off the mains.

The short answer: in Australia, record at 25 or 50 frames per second, not 30 or 60. If your camera lets you set the shutter speed, use 1/50 or 1/100 of a second. That fixes most of it. What is left is usually the lights themselves.

## Why does my video flicker under LED lights?

Most lights do not give off a steady glow. They brighten and dim many times a second, too fast for your eyes to notice. A camera notices, because each frame is a short slice of time, and if those slices land at different points in the light's cycle, each frame comes out a slightly different brightness.

Australia's mains power runs at [50 Hz](https://en.wikipedia.org/wiki/Mains_electricity_by_country). Lights on that supply carry a ripple at [twice the mains frequency](https://en.wikipedia.org/wiki/Stroboscopic_effect), so 100 times a second here. LEDs do not flicker by nature, but they pass on whatever ripple their driver lets through, and the same article notes that cheaper drivers with less smoothing tend to let through more.

Phones make it worse in one specific way. Most use an electronic rolling shutter, which reads the sensor line by line from top to bottom, so the top and bottom of a single frame are exposed at slightly different moments. When the light is pulsing, you get horizontal bands instead of an even flicker, and they drift as the timing slips.

## Why the usual advice gets it backwards here

Search for a fix and many of the top results are written for the United States, where mains power is 60 Hz. A [BGR piece from July 2026](https://bgr.com/2204818/why-do-led-lights-flicker-on-camera/), for example, tells you to pick a shutter speed divisible by 60, such as 1/60 or 1/120. That is right for 60 Hz power. On Australian power it is exactly the setting that causes the bands.

The camera rule is simple: each exposure should cover whole cycles of the light. With a 100 Hz ripple, one cycle lasts 1/100 of a second. A 1/100 exposure catches one full cycle, and 1/50 catches two, so every frame gets the same amount of light. A 1/60 exposure catches one and two-thirds of a cycle, and the leftover third changes from frame to frame.

| Frame rate | Usual shutter | Under 50 Hz lighting |
|---|---|---|
| 25 fps | 1/50 | Clean |
| 50 fps | 1/100 | Clean |
| 30 fps | 1/60 | Bands or pulsing likely |
| 60 fps | 1/120 | Bands or pulsing likely |
| 24 fps | 1/48 | Close, but can show a slow pulse |

The 1/50 and 1/100 settings also work for frame rates that are not multiples of 25, if your camera allows it. The frame rate matters most when the phone picks the shutter for you, because it will keep the shutter at or faster than one frame's length.

## How to fix video flicker on a phone

Phones handle this differently, and most do not let you set the shutter speed in the normal camera app. Here is what I would check, in order.

1. **Change the frame rate to 25.** Apple's [iPhone User Guide](https://support.apple.com/en-ie/guide/iphone/change-video-recording-settings-iphc1827d32f/16.0/ios/16.0) says the camera records at 30 fps by default, and that on iPhone XS, XR and later you can switch between 24, 25, 30 and 60 fps from the quick toggles at the top of the screen in Video mode. On Android, look for a frame rate setting in the video options or in a Pro video mode. Where it sits depends on the brand.
2. **Turn off automatic low-light frame rates.** The same Apple guide says the iPhone can drop the frame rate to 24 fps in low light. That helps in a dim room, but 24 does not line up with 100 Hz lighting, so turn it off when you are filming indoors under mains lights.
3. **Use 1/50 or 1/100 if you can set the shutter.** Pro modes on many Android phones, and third-party camera apps on both platforms, let you do this. If the picture is too bright at 1/50, lower the ISO first.
4. **Shoot a ten-second test.** Pan slowly across a plain light-coloured wall under the lights you will be filming in, then play it back on the phone at full screen. Bands show up most clearly on flat surfaces.
5. **Keep every clip at the same frame rate.** Mixing 25 and 30 fps footage in one edit causes a stutter of its own. YouTube's [upload guidance](https://support.google.com/youtube/answer/1722171?hl=en) asks for video to be uploaded at the frame rate it was recorded, and lists 25 and 50 among the common ones, so there is no reason to convert to 30 for the platforms.

![A man in a white Rokiovertime tee lifting a dumbbell from a rack in front of a gym mirror, with his reflection and a training partner visible in the glass](/img/blog/gym-promo-frame-training-partners-dumbbell-rack.jpg "A gym floor under rows of ceiling lights, the kind of place a 30 fps phone clip comes back banded.")

## What about slow motion?

Slow motion is where this gets hard. At 120 or 240 fps, each frame is shorter than one cycle of the light, so no shutter setting can catch a whole cycle. Under most mains-powered lighting, slow-motion footage will pulse to some degree. BGR's article makes the same point about slow motion being worse.

The fixes are outside the camera: shoot near a big window or outside, bring your own flicker-free lights, or skip slow motion for that shot. In a gym or a workshop that usually means planning which shots need slow motion and finding the best-lit corner for them.

## When the lights themselves are the problem

Sometimes the settings are right and the footage still flickers. That usually comes down to the lights.

- **Dimmed LEDs.** Many LED dimmers work by switching the light on and off very quickly. The [flicker article](https://en.wikipedia.org/wiki/Flicker_(light)) lists this kind of dimming, pulse-width modulation, as one of the things that shapes how much a light flickers. Turn dimmers up to full for the shoot.
- **Cheap or ageing fittings.** A single fitting with a poor driver can flicker when the rest of the room is fine. If one tube or panel shows up badly, switch it off for the shoot.
- **Mixed lighting.** Old fluorescent tubes next to new LED panels, or decorative strip lights on a different controller, each pulse in their own way. Switching off the odd one out often fixes it.
- **Screens in the shot.** A TV or a monitor refreshing at its own rate can roll on camera even when the room lights are fine.

This is the main reason a gym, a detailing bay or a factory floor needs a quick look before a video shoot. The photo at the top of this post was taken in a detailing bay under hexagonal LED ceiling fittings. A still photo hides most of the problem. A video does not.

## How I handle it on a shoot

My cameras are set to 25 or 50 fps with a matching shutter for anything shot indoors in Australia, and I do a test under the actual lights before we start rolling. If a fitting flickers no matter what, we switch it off or light around it. You can see the effect for yourself in the frame rate demo on the [video page](/video.html#frame-rate): switch on mains lighting, then change the frame rate and shutter angle to watch the bands come and go.

If you are planning one shoot that has to cover Reels, your website and YouTube, the post on [social media video sizes](/blog/social-media-video-sizes.html) covers framing. For gyms and studios, the [sport and fitness photography](/photography/sport-fitness.html) page shows the kind of indoor work I do, and the same planning applies to [automotive shoots](/photography/automotive.html) in workshops and detailing bays.

If you have footage that keeps coming back banded, or a shoot coming up in a space full of LED lights anywhere around Bathurst, Orange or the wider Central West, [get in touch](/contact.html) and tell me where you are filming.
