# Card Crate campaign calendar

Builds starting with 1.3.93 read events.json on this branch. Edit the list in GitHub to schedule existing scenes without shipping another APK. The app checks after startup or resume with a six-hour cache. Previously cached content stays available offline. The first matching entry wins, including both dates in the phone's calendar.

Example

```json
[
  {"start":"2027-02-14","end":"2027-02-14","scene":2,"style":1,"title":"Dinner for two","hi":"दो दिलों की दावत"}
]
```

Keep the document under 16 KiB and at most 40 entries. Use short plain headlines up to 30 characters. Style 0 uses bold type, 1 uses a serif headline and 2 uses a capsule label. Scenes 0–7 are coffee, shopping, dinner, movies, rides, snacks, train tea and fireworks. Voucher eligibility and actions are calculated on device. Never include voucher data in the feed.

To replace photography add an optional art field such as "dinner-02.webp". Upload the matching WebP to this branch root, using a new filename per revision. Use a 3:1 photo with a quiet centre, 600–1600 pixels wide and at most 192 KiB. Optional downloads require detected Wi-Fi. Other devices use the embedded scene. Only one custom image is cached. The app does not interpret remote code, actions or links. To remove overrides publish an empty JSON array.
