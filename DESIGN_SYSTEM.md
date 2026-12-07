# Fitness OS UI/UX design standards

## Product direction
Fitness OS is a personal performance workspace, not a gamified calorie counter. The interface should feel calm, precise, private, and premium. Prioritize useful daily decisions over decorative charts or invented insights.

## Visual system
- Production: dark graphite/forest base with restrained lime accent.
- Development: distinct violet palette and persistent non-production banner.
- Manrope for display hierarchy; DM Sans for interface/body copy.
- Use an 8px spacing rhythm, 14–22px corner radii, subtle borders, and low-contrast surface layering.
- Reserve accent color for active navigation, primary actions, progress, and important status.
- Avoid visual noise, excessive gradients, glass effects, and shadows.

## Information architecture
- Overview: what happened today, what remains, and what needs attention.
- Nutrition: food entry, daily totals, and targets.
- Training: sessions, exercises, sets, and progression.
- Body & recovery: measurements, steps, sleep, and supplements.
- Settings: profile, targets, privacy, install, and data import.
- Mobile: fixed bottom navigation with safe-area spacing.

## Interaction and accessibility
- Visible keyboard focus and clear disabled/loading states.
- Semantic navigation, aria-current, labels, and status announcements.
- Touch targets of at least 44px where practical.
- Respect prefers-reduced-motion; never rely on color alone for status.
- Validate forms at entry and explain errors in plain language.
- Empty states explain missing data and how to add it.

## Data integrity and trust
- Display only authenticated Supabase account records.
- Never infer or fabricate calories, macros, weight, sleep, or activity.
- Distinguish manual entries from imported/device data.
- Keep health data scoped to the signed-in user and explain import limitations.
- Supplement tracking is not dosing or medical advice.

## Responsive behavior
- Design mobile-first, then expand to tablet and desktop.
- Keep 320px screens free of horizontal overflow.
- Group related metrics and forms with clear headings.
- Forms collapse to one column on narrow screens and retain logical tab order.
