# Generali OneForm — Design System

## Product direction
A trusted insurance application portal for HQ staff, agents and customers. Use a calm, professional enterprise interface: Swiss/minimalist layout, generous whitespace, clear hierarchy, fast scanning and accessible form interactions.

## Brand and color
Generali red remains the primary brand accent. Do not replace it with a generic SaaS blue/teal palette.

- Primary: #B12C1B
- Primary hover: #8F2215
- Soft brand surface: #FBEDEA
- Text: #202633
- Muted text: #667085
- App background: #F5F6F8
- Surface: #FFFFFF
- Border: #E4E7EC
- Success: #167A45
- Warning: #A15C00
- Danger: #B42318
- Focus ring: #B12C1B

Use red for primary actions, selected states and important brand markers only. Use status colors with text labels; never rely on color alone.

## Typography
Use the system sans-serif stack already used by the application. Keep body text at 16px or larger for customer form entry where practical. Use existing serif display treatment only for large welcome headings; operational dashboard headings should use the sans-serif stack for quick scanning.

## Layout patterns
### Staff (HQ / Agent)
- Compact app shell with clear top navigation.
- One obvious primary action for creating a customer application link.
- PI + PL + GPA pack composer is a single action with one customer email and one shareable link.
- Show PI, PL and GPA as three independent statuses within a grouped customer record.
- Keep FGI as a separate standalone product.
- Search/filter, status summary, then application list.
- Avoid oversized marketing hero content after staff login.

### Customer
- Welcome panel with three distinct product cards: PI, PL and GPA.
- Each card shows its own status, progress and Start / Continue / View action.
- The customer may choose any order; saving or submitting one form must not lock the other two.
- Shared applicant/company information should be reused where appropriate and remain editable.
- FGI is separate and must not appear inside the PI/PL/GPA pack.

### Form filling
- Keep the original question wording and official Generali PDF layout unchanged.
- Use a clear stepper, section headings, visible labels and concise helper text.
- Validate on blur and on submit; place errors beside the relevant field.
- Keep draft/save feedback visible and do not lose work when navigating between steps.
- Do not introduce UI changes that alter PDF mapping, field names, form schemas or backend authorization.

## Components
- Buttons: minimum 44px touch height; primary red, secondary neutral outline.
- Cards: white surfaces, 12–16px radius, subtle border and restrained shadow.
- Inputs: minimum 44px height, 16px text, visible label, strong focus ring.
- Status: text + semantic color + optional icon; do not use emoji as icons.
- Navigation: predictable back behavior and keyboard-accessible controls.

## Responsive and accessibility
- Mobile-first; verify widths 375, 768, 1024 and 1440px.
- No horizontal overflow.
- All interactive controls keyboard reachable with visible focus.
- Minimum 44×44px touch targets where practical.
- Maintain at least 4.5:1 contrast for normal text.
- Respect prefers-reduced-motion.
- Use SVG icons from one consistent icon set; no emoji-only iconography.

## Motion
Use subtle 150–250ms transitions for hover, focus and state changes. Motion must communicate feedback and must not delay form entry or hide important content. Respect prefers-reduced-motion.

## Guardrails
- Preserve Supabase login, role checks, RLS, session behavior and all existing security controls.
- Preserve official Generali PDF templates and current overlay coordinates.
- Keep existing single-form links and FGI compatibility while implementing multi-form packs.
- No paid Mobbin dependency.
