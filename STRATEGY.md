# GNR Partners — product strategy

## Positioning

GNR Partners is a boutique real-estate concierge for Istanbul and Antalya. It is not a public classifieds board and does not compete with Sahibinden by listing volume. The public portfolio is deliberately small, curated and represented by the agency.

The promise is: **selected residences, personal responsibility and careful execution**.

## Audiences

- Property owners who want to delegate listing, tenant screening, viewings, contracts and handover.
- Tenants, relocators and investors looking for a trusted personal selection.
- GNR staff who need a single place to manage properties, leads and follow-ups.

## Public experience

- `Seçili portföy`: a premium editorial portfolio, not a marketplace.
- Each property has approved photography, essential facts, availability status and a CTA to request a viewing or personal selection.
- No public outbound links to classified marketplaces. An external source URL, where one exists, is an internal staff-only record.
- Turkish, English and Russian are first-class languages.
- Two primary conversion journeys: **request a residence** and **entrust a property to GNR**.
- `/welcome` will be a short NFC/QR landing page for personal meetings. It captures its own attribution source.

## Operating model

Property workflow: `prospect → agreed → shoot → preparing → published → viewings → reserved → rented/sold`.

Lead workflow: `new → contacted → qualified → viewing → contract → won/lost`.

Every new public lead is written to Supabase, attributed to a source and kept under its current ownership for 180 days. Staff receive a Telegram notification in the next implementation phase. WhatsApp Business API is a later integration, after its official account and templates are available.

## Data and privacy

- Every business record belongs to an `agency_id`; GNR is the initial agency.
- The database stores KVKK acknowledgement evidence and limits technical evidence to salted hashes.
- Personal data must not be collected from third-party classifieds by scraping or used for bulk outreach without an appropriate legal basis and review by Turkish counsel.
- Row Level Security isolates each agency's data.

## Product sequence

1. Finish the premium public site and real property presentation.
2. Connect Supabase: agencies, properties, leads, consent evidence and attribution.
3. Launch two public forms and Telegram lead notifications.
4. Ship `/welcome` for NFC and QR cards.
5. Ship a lightweight staff admin: properties, price/status changes and leads.
6. Add secure personal offer links for VIP clients.
7. Use real GNR operations to validate the workflow before launching a multi-agency white-label product.

## Commercial model

For GNR: property-management and transaction commissions, plus premium listing production.

For the platform: initial setup plus a monthly subscription for website, CRM, lead attribution, hosting and support. Content production, integrations and later white-label branding are paid add-ons.
