# EMD PHARMA — Emerald Medical Distributors

EMD PHARMA is a wholesale-first medical distribution website and internal business workspace. The public website and private Admin Desk are deployed as separate Vercel projects and use the same Supabase database.

## Live URLs
- Public website: https://emdpharma.vercel.app/
- Separate private Admin Desk: https://emd-pharma-admin.vercel.app/
- Customer Help Center: https://emdpharma.vercel.app/help-center.html
- EMD STORE: https://emdpharma.vercel.app/store.html

## Public website
- `index.html` — business website, delivery checker, order tracking and customer enquiry forms
- `style.css` — emerald-green and white visual system with 3D floating pharma artwork
- `script.js` — navigation, enquiry, complaint, feedback, career, partner and delivery-check submissions
- `help-center.html`, `support.css`, `support.js` — help center, email OTP customer support tickets and guided FAQ bot
- `store.html` — public store catalogue / ordering experience
- `supabase-client.js` — public Supabase client configuration

## Separate Admin Desk
The Admin Desk is a separate Vercel project using repository root directory `emd-admin/`. It is not embedded in the public website and is not linked in public navigation.

Admin URL: https://emd-pharma-admin.vercel.app/

Admin sign-in uses Supabase email OTP and checks `public.profiles.role = 'admin'`. Data access is also enforced by database RLS and the existing private admin role function.

### Admin modules and capabilities
1. Business overview and live database counts
2. Recent orders and recent submissions
3. Orders inbox and status management
4. Manual order creation
5. Product catalogue management
6. Add product with SKU and pack size
7. Draft / published / archived visibility
8. Product edit
9. Stock quantity update
10. Product search and visibility filters
11. Customer profile directory
12. Business enquiries inbox
13. Enquiry status follow-up
14. Customer complaints
15. Support ticket management
16. Medical store partner registrations
17. Career / MR applications
18. Customer feedback
19. Delivery-area checks
20. Combined All Website Submissions inbox
21. Global inbox search and type filtering
22. Order status filtering
23. Support status filtering
24. CSV export for each major data section
25. Combined submissions CSV export
26. Print-friendly report view
27. Website store-mode settings
28. Licence-verification status display
29. Live-ordering guard while licence flag is not verified
30. Admin action audit log
31. Manual refresh and periodic overview refresh
32. Responsive mobile navigation
33. Submission detail viewer
34. Role-checked admin OTP login and logout

## Website form → Admin module mapping
- Business Enquiry form → Business Enquiries + All Submissions
- Partner Registration form → Store Registrations + Business Enquiries + All Submissions
- Complaint form → Support & Complaints + All Submissions
- Feedback form → Customer Feedback + All Submissions
- Career form → Career Applications + All Submissions
- Delivery checker → Delivery Area Checks + All Submissions
- EMD STORE order creation → Orders + All Submissions
- Customer email accounts → Customer Accounts

Delivery checker submissions are written to `public.support_requests` as `delivery_help` records so the owner can see each attempted location check in the Admin Desk.

## Database and security
- Shared Supabase project: `gedhpqkyofpkmdpclodr`
- Public browser code uses only the Supabase publishable key.
- Never put a Supabase service-role or secret key in browser code.
- Admin login is verified against `profiles.role = 'admin'`.
- Existing database RLS policies protect products, orders, enquiries, support requests, pricing, settings and audit records.
- Customers can read only their own support tickets; admins use the private admin policy.
- Product publishing and live store mode remain blocked unless the licence verification flag is enabled.
- Legacy `/emd-control/` and `/order-desk.html` paths redirect to the separate Admin Desk.

## Deployment
- Public website project: `emdpharma` (repository root)
- Admin project: `emd-pharma-admin` (root directory `emd-admin`)
- Git branch: `main`
- Both projects use the same Supabase database.

## Before operational use
1. Test customer OTP delivery from the Help Center.
2. Test each public form and confirm it appears in the correct Admin module and All Submissions.
3. Test a delivery-area lookup and confirm it appears in Delivery Area Checks.
4. Test a manual order and verify the Orders list.
5. Sign in with an authorised admin account and verify statuses can be updated.
6. Confirm another customer cannot view another customer's support ticket.
7. Verify actual licences and permissions before enabling product publication or live order fulfilment.

## Regulatory note
EMD PHARMA is a wholesale-first business project. Product supply and transactions must remain subject to all applicable licences, approvals and legal requirements. The website and admin controls do not themselves establish regulatory authorisation.
