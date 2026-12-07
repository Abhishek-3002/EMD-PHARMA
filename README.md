# EMD PHARMA — Emerald Medical Distributors

Responsive wholesale-first business website built with HTML, CSS and vanilla JavaScript, hosted on Vercel and connected to Supabase.

## Public website
- `index.html` — main website and enquiry flows
- `style.css` — responsive emerald-green and white design system
- `script.js` — navigation, enquiry forms, delivery checker, order tracking and WhatsApp handoff
- `help-center.html` — customer Help & Support Centre
- `support.css` / `support.js` — support UI, email OTP sign-in, customer tickets, ticket history and guided FAQ assistant
- `supabase-client.js` — public Supabase client configuration
- `privacy.html`, `terms.html` and policy pages — legal and service information

## Help & Support Centre
Open `/help-center.html` from the public website. Customers can:
- Search support topics and FAQs
- Choose order, delivery, payment, return/exchange, damaged/missing/wrong item, product/stock, invoice/GST, account or general support
- Sign in with email OTP
- Create a unique support ticket
- View their own ticket history and current recorded status
- Use the guided FAQ bot, WhatsApp, phone or email contact

Support tickets are stored in `public.support_requests`. The table has a nullable `user_id` linked to `auth.users`; customer SELECT access is restricted to rows where `user_id = auth.uid()`. Admin read/update permissions remain controlled by the existing private admin policies. Anonymous legacy complaint/feedback/career forms can still create unlinked requests.

The EMD Supabase project has the support ticket ownership schema and policies applied. Email OTP sign-in uses Supabase Auth. If email delivery settings are changed, test OTP delivery before announcing the feature.

## Private admin
The owner dashboard remains under `/emd-control/` and is not linked as a public customer navigation item. It uses the existing admin role check and private Supabase policies. Support requests are available in the Support & complaints view; valid status values are New, Reviewing, Resolved and Closed.

## Before publishing changes
1. Confirm the Vercel project is connected to this repository's `main` branch and allow the deployment to finish.
2. Test email OTP delivery from `/help-center.html`.
3. Create a test customer ticket and confirm it appears in My Support Tickets.
4. Sign in to the private admin dashboard and verify the ticket appears under Support & complaints; update it to Reviewing or Resolved.
5. Verify the same ticket is not visible to another customer account.
6. Test existing enquiry, complaint, career, delivery-check and order-tracking flows.

## Business and regulatory note
EMD PHARMA is a wholesale-first business project. Product supply and transactions must remain subject to all applicable licences, approvals and legal requirements. Do not publish unverified licence, customer-count, service-area or product claims.
