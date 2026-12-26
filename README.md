# Canada GST/PST/HST Calc

An offline-first Canadian sales tax calculator and CRA $30,000 small-supplier threshold tracker for phones, tablets, and desktops.

## Features

- **All 13 Canadian Provinces & Territories (2026 rates)**: Instant forward (pre-tax → total) and reverse (total → pre-tax) calculation across GST (5%), HST (ON 13%, NS 14% effective Apr 1, 2025, NB/NL/PE 15%), GST+PST/RST (BC 12%, MB 12%, SK 11%), and GST+QST (QC 14.975% non-compounded).
- **13-Jurisdiction Comparison Table**: Compare the same amount across every province and territory side-by-side.
- **CRA $30,000 Small-Supplier Tracker**: Track rolling 4 consecutive calendar quarters against the $30,000 CAD registration threshold, single-quarter breach alerts, exact cessation/charging/29-day registration dates, and the $0 taxi/rideshare exception.
- **100% Local & Offline**: All calculations and saved quarters stay in your browser (`localStorage`). Zero uploads or external runtime dependencies.

> **Disclaimer**: For local estimation only — not formal tax or legal advice. Based on 2026 CRA and provincial sales tax rates.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ca-gst-hst/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone single-file copy (`ca-gst-hst.html`).

Supports Canadian English (`en`) and Canadian French (`fr`) in Beta (`v001 · Beta`).

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
