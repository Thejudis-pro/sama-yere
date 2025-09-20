# Sama Yéere - Tailoring Management App Design Guidelines

## Design Approach
**Reference-Based Approach**: Drawing inspiration from **WhatsApp** and **Notion** for their accessibility-first design and clear visual hierarchy, essential for supporting non-literate users through visual cues and voice interactions.

## Core Design Principles
- **Accessibility-first**: Large touch targets, high contrast, voice-guided navigation
- **Cultural authenticity**: Senegalese-inspired visual elements and warm color palette
- **Role-based clarity**: Distinct visual languages for tailor and client interfaces
- **Voice-centric interaction**: Prominent microphone buttons and audio feedback

## Color Palette
**Primary Colors (Senegalese-inspired):**
- Deep Terracotta: `15 75% 45%` - Primary brand color reminiscent of traditional clay
- Rich Indigo: `220 65% 35%` - Secondary color inspired by indigo dye traditions
- Warm Sand: `35 25% 85%` - Background and neutral tones

**Status Colors:**
- Urgent: `0 85% 60%` - Vibrant red for urgent orders
- In Progress: `45 90% 55%` - Golden yellow for active work
- Completed: `120 65% 45%` - Forest green for completion

**Dark Mode Adaptations:**
- Deep Terracotta becomes: `15 60% 65%`
- Rich Indigo becomes: `220 50% 55%`
- Backgrounds: Dark navy `220 25% 15%`

## Typography
- **Primary Font**: Inter (Google Fonts) - Clean, accessible readability
- **Display Font**: Poppins (Google Fonts) - For headers and CTAs
- **Font Sizes**: Large base size (18px) for accessibility, with clear hierarchy

## Layout System
**Tailwind Spacing Units**: Primary use of `4`, `6`, `8`, `12`, `16` for consistent rhythm
- Touch targets minimum `12` (48px) for accessibility
- Card spacing uses `6` and `8` for comfortable density
- Section breaks use `12` and `16` for clear separation

## Component Library

### Core Interface Elements
- **Voice Input Buttons**: Large circular buttons (80px+) with prominent microphone icons and pulsing animations during recording
- **Status Cards**: Color-coded order cards with clear visual hierarchy and large typography
- **Navigation**: Tab-based navigation with icons and text labels for clarity

### Tailor Dashboard Components
- **Order Grid**: Cards with customer photos, status indicators, and priority flags
- **Calendar View**: Monthly/weekly views with color-coded appointments
- **Quick Actions**: Floating action buttons for common tasks (new order, call client)

### Client Interface Components
- **Simple Order Tracking**: Progress bars with visual milestones
- **Photo Upload Zones**: Large, clear areas for measurement photos with guidance overlays
- **Voice Prompts**: Animated speaking icons with clear call-to-action text

### Forms and Inputs
- **Measurement Inputs**: Visual measurement guides with voice input alternatives
- **Fabric Selection**: Image-based selection with voice descriptions
- **Date Pickers**: Large calendar interfaces with voice date input

## Accessibility Features
- **High Contrast Mode**: Enhanced contrast ratios exceeding WCAG AAA standards
- **Voice Navigation**: Audio prompts in Wolof with French alternatives
- **Visual Indicators**: Icons paired with text for all status updates
- **Touch Accessibility**: Minimum 44px touch targets throughout

## Cultural Design Elements
- **Wax Print Patterns**: Subtle background textures inspired by traditional fabrics
- **Warm Color Transitions**: Gentle gradients between terracotta and sand tones
- **Cultural Icons**: Traditional tailoring tools and Senegalese motifs in interface elements

## Images
**Profile Placeholders**: Illustrated avatars representing diverse Senegalese users
**Fabric Samples**: High-quality textile photography for material selection
**Measurement Guides**: Clear instructional diagrams for body measurements
**Cultural Illustrations**: Subtle traditional patterns for empty states and backgrounds

**Hero Images**: No large hero images - focus on functional, card-based layouts that prioritize content accessibility over visual drama.

This design system balances modern app functionality with cultural authenticity and accessibility requirements, ensuring the app serves both literate and non-literate users effectively through voice-first interactions and clear visual hierarchies.