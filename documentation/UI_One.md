# MASTER PROMPT: RECREATE THE EXACT FOODRESCUE UI DESIGN

## Project Name
**FoodRescue – AI-Powered Food Rescue and Smart Distribution System**

## 1. YOUR ROLE

Act as a Senior UI/UX Designer and Senior Frontend Developer.

I have attached a reference image showing the exact dashboard design I want.

Your task is to recreate this UI as a fully functional React.js application.

**IMPORTANT: The attached image is the primary design reference. Follow its layout, positioning, proportions, colors, spacing, typography, cards, sidebar, icons, charts, and overall appearance as closely as possible.**

Do not create a completely different design. Do not simplify the interface. Do not replace the design with a generic dashboard template.

The final result should look extremely close to the attached reference image.

## 2. TECHNOLOGY STACK

Use the following technologies:

Frontend:
- React.js
- Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- React Router DOM
- Lucide React
- Axios
- Recharts
- React Leaflet
- React Hot Toast

Backend integration (later phase):
- Node.js
- Express.js
- MongoDB Atlas
- JWT Authentication
- Socket.IO

For this UI development phase, use realistic mock data. Keep the frontend architecture ready for future backend integration.

## 3. EXACT DESIGN REQUIREMENTS

### Overall Design

Recreate the attached design with these characteristics:

- Modern SaaS dashboard.
- Clean white and light blue-grey background.
- Dark emerald green sidebar.
- Soft green, blue, purple, and orange accent colors.
- Rounded cards with subtle shadows.
- Smooth gradients.
- Modern typography.
- Consistent spacing and alignment.
- Professional icons.
- Clear visual hierarchy.

Suggested colors:

- Primary Dark Green: #004D38
- Primary Green: #008F4C
- Accent Green: #16A34A
- Light Green: #E8F8E9
- Background: #F4F7FC
- Blue: #2384F5
- Purple: #9747E8
- Orange: #F59E0B
- Main Text: #10251D
- Secondary Text: #64748B

Use a consistent design system throughout the application.

## 4. MAIN DASHBOARD LAYOUT

Create a desktop dashboard matching the reference image.

### A. Left Sidebar

Create a fixed vertical sidebar.

Design:
- Width approximately 193px on a 1536px desktop layout.
- Dark green gradient background.
- FoodRescue logo at the top.
- White navigation icons.
- White navigation labels.
- Active navigation item with a brighter green background.
- Rounded navigation item corners.
- Notification count badge.
- Decorative plant illustration at the bottom.
- A small motivational card saying:

"Together we can build a Hunger-Free India ❤️"

Navigation items:

1. Dashboard
2. My Donations
3. Add Donation
4. Track Orders
5. NGO Directory
6. Volunteer
7. Notifications
8. Analytics
9. Settings
10. Logout

Use Lucide React icons.

### B. Top Navigation Bar

Create a horizontal header at the top of the main content area.

Include:

- Search bar with search icon.
- Placeholder: "Search donations, NGOs..."
- Notification bell icon.
- Red notification badge showing 3.
- User profile avatar.
- User name: Rahul Sharma.
- User role: Donor.
- Profile dropdown.

Keep the header clean and minimal.

### C. Hero Section

Create a large promotional hero card.

Layout:
- Left side: Text content.
- Right side: Large food donation image.
- Light green gradient background.
- Rounded corners.
- Attractive visual presentation.

Content:

Small label:
"Food Rescue Initiative"

Main heading:
"Reduce Food Waste, Feed the Needy"

Description:
"Together we can make a difference by sharing surplus food with those in need."

Buttons:
- Donate Food →
- Learn More

The right side should display a realistic high-quality photograph of hands holding a cardboard box filled with fresh vegetables.

The image should closely match the attached reference.

### D. Impact Statistics Cards

Display four separate cards in a 2-column grid beside the hero section.

Card 1:
- Icon: Food box.
- Value: 2.5K+
- Label: Food Rescued.
- Growth: ↑ 12%.
- Green theme.

Card 2:
- Icon: People.
- Value: 1M+
- Label: People Helped.
- Growth: ↑ 18%.
- Blue theme.

Card 3:
- Icon: Building.
- Value: 5K+
- Label: NGOs Partnered.
- Growth: ↑ 10%.
- Purple theme.

Card 4:
- Icon: Volunteers.
- Value: 50K+
- Label: Volunteers.
- Growth: ↑ 15%.
- Orange theme.

Each card must have:
- A large colored icon background.
- Large bold numerical value.
- Description.
- Growth indicator.
- Soft colored gradient background.
- Rounded corners.

## 5. MAIN DASHBOARD CONTENT

Below the hero section, create three main cards in a horizontal layout.

### A. Food Donation Overview

Create a large chart card.

Title:
"Food Donation Overview"

Use Recharts to create a responsive line chart.

Chart configuration:
- Green line: Donations.
- Blue line: Deliveries.
- X-axis: Jul, Aug, Sep, Oct, Nov, Dec.
- Y-axis: Donation quantities.
- Smooth curves.
- Light grid lines.
- Circular data points.
- Tooltip on hover.
- Legend at the top.

Display two highlighted values:
- Donations: 1.5K
- Deliveries: 1.3K

Add a dropdown:
"Last 6 Months"

### B. AI Food Assessment

Create a dedicated AI assessment card.

Title:
"AI Food Assessment"

Include:
- Food image showing fresh vegetables.
- Green success icon.
- Status: Fresh-Looking.
- Confidence: 92%.
- Information message:

"Safe for donation. Please follow food safety guidelines."

Button:
"View Details →"

Use a green-tinted assessment result section.

IMPORTANT:
Do not present image classification as proof that food is safe to eat. This is only an AI-assisted visual assessment. Include a human verification and food safety disclaimer in the detailed assessment.

### C. Food Distribution Map

Create a map card.

Title:
"Food Distribution Map"

Add:
- Live status indicator.
- Map using React Leaflet.
- OpenStreetMap tiles.
- Donor marker.
- Volunteer marker.
- NGO destination marker.
- Blue route line connecting locations.
- Zoom controls.
- Small map legend.

The map should have a realistic street-map appearance.

Do not use Google Maps.

Use OpenStreetMap for map tiles and Leaflet for displaying the map.

## 6. BOTTOM DASHBOARD SECTION

Create three separate cards.

### A. Quick Actions

Title:
"Quick Actions"

Create four colorful action cards:

1. Add Donation
   - Gift icon.
   - Green background.

2. Find NGO
   - Users icon.
   - Blue background.

3. Assign Volunteer
   - User icon.
   - Purple background.

4. View Map
   - Map pin icon.
   - Orange background.

Each action card should be clickable and navigate to its corresponding page.

### B. Recent Activities

Title:
"Recent Activities"

Display a vertical timeline.

Activity 1:
- New donation received.
- Fresh vegetables · 5 kg.
- 2 min ago.

Activity 2:
- NGO accepted donation.
- Hope Foundation.
- 5 min ago.

Activity 3:
- Volunteer assigned.
- Arun Kumar.
- 10 min ago.

Activity 4:
- Food delivered.
- To Children's Home.
- 15 min ago.

Use different colored timeline indicators and matching icons.

Add:
"View All →"

### C. Motivational Banner

Create a promotional card with a yellow-green gradient.

Heading:
"Small Act... Big Impact!"

Description:
"Let's work together for a hunger-free tomorrow."

Button:
"Join Our Mission →"

Right side:
- Illustration of hands holding a globe shaped like a green heart.
- Small plant elements.

Make the banner visually similar to the reference image.

## 7. ADDITIONAL PAGES

Create the following pages using the same design system.

Every page must maintain:
- Same sidebar.
- Same header.
- Same typography.
- Same card design.
- Same color palette.
- Same spacing.
- Same rounded corners.
- Same responsive behavior.

### Page 1: Dashboard
Recreate the attached reference design as the main Donor Dashboard.

### Page 2: My Donations

Include:
- Donation statistics.
- Search and filters.
- Donation table/cards.
- Food images.
- Donation status badges.
- Quantity.
- Preparation date.
- NGO information.
- View Details action.

Statuses:
- Pending.
- Matched.
- Accepted.
- Pickup Scheduled.
- Delivered.
- Cancelled.

### Page 3: Add Donation

Create a modern donation form.

Fields:
- Food Name.
- Food Category.
- Quantity.
- Unit.
- Food Image Upload.
- Preparation Date and Time.
- Storage Condition.
- Pickup Address.
- Additional Instructions.

Add:
- Image preview.
- Drag-and-drop upload area.
- Form validation.
- Submit Donation button.

### Page 4: Track Orders

Include:
- Donation details.
- Assigned volunteer.
- NGO information.
- Pickup status.
- Delivery status.
- Estimated delivery time.
- Interactive map.
- Route visualization.

### Page 5: NGO Directory

Include:
- NGO listing cards.
- NGO image/logo.
- NGO name.
- Location.
- Food requirements.
- Distance.
- Capacity.
- Verification badge.
- View Profile button.

Add search and category filters.

### Page 6: Volunteer

Include:
- Volunteer statistics.
- Volunteer profiles.
- Availability status.
- Assigned tasks.
- Location.
- Contact information.
- Assignment action.

### Page 7: Notifications

Include:
- Notification list.
- Donation updates.
- NGO acceptance.
- Volunteer assignment.
- Pickup updates.
- Delivery confirmation.
- Mark as read.
- Mark all as read.

### Page 8: Analytics

Include:
- Total food rescued.
- Total donations.
- Completed deliveries.
- Active NGOs.
- Monthly donation trends.
- Food category distribution.
- Delivery performance.
- Impact statistics.

Use Recharts.

### Page 9: Settings

Include:
- Profile information.
- Account settings.
- Password management.
- Notification preferences.
- Location settings.

## 8. ROLE-BASED DASHBOARDS

Create separate dashboards for all four user roles.

### Donor Dashboard
The primary dashboard must follow the attached reference image.

Donor features:
- Add donations.
- Manage donations.
- Track donation status.
- View NGO acceptance.
- View assigned volunteers.
- View donation history.

### NGO Dashboard

Include:
- Available Donations.
- Received Food This Month.
- Active Pickups.
- Nearby Donations.
- Accept Donation action.
- Request Pickup.
- Donation History.
- Impact Statistics.

### Volunteer Dashboard

Include:
- Assigned Tasks.
- Completed Deliveries.
- Total Distance.
- Next Pickup Task.
- Pickup Address.
- Delivery Destination.
- Live Route Map.
- Update Task Status.

### Admin Dashboard

Include:
- Total Users.
- Total Donations.
- Active Pickups.
- Completed Deliveries.
- Food Donation Trends.
- Food Category Distribution.
- Recent Activities.
- User Management.
- NGO Verification.
- Volunteer Management.
- System Analytics.

Use the same visual identity across all role dashboards.

## 9. FUNCTIONALITY REQUIREMENTS

Do not build a static screenshot.

Implement actual UI interactions:

- Sidebar navigation.
- React Router page navigation.
- Search functionality.
- Dropdown menus.
- Profile menu.
- Notification menu.
- Functional buttons.
- Form validation.
- Image preview.
- Donation filters.
- Responsive charts.
- Map markers and routes.
- Toast notifications.
- Modal dialogs.
- Loading states.
- Empty states.
- Confirmation dialogs.

Use realistic mock data where backend APIs are not yet connected.

Keep API services separate so they can later be connected to the Node.js backend.

## 10. RESPONSIVE DESIGN

Desktop:
- Match the reference image as closely as possible.
- Sidebar fixed on the left.
- Main content uses a multi-column dashboard grid.

Tablet:
- Responsive sidebar.
- Two-column card layouts where appropriate.
- Charts and maps resize correctly.

Mobile:
- Collapsible sidebar or mobile drawer.
- Single-column dashboard.
- Responsive hero section.
- Cards stack vertically.
- No horizontal overflow.
- Touch-friendly buttons.

## 11. IMAGE AND ICON REQUIREMENTS

Use:
- Lucide React for icons.
- High-quality food photography.
- Consistent icon sizes.
- Rounded image corners.
- Suitable illustrations.

Use real image assets from royalty-free sources or local project assets.

Do not use emoji as replacements for professional interface icons.

Do not use a screenshot as the dashboard background. Build every component individually in React and CSS.

## 12. PROJECT FOLDER STRUCTURE

Organize the frontend cleanly:

frontend/
  src/
    assets/
      images/
      icons/
    components/
      layout/
      dashboard/
      charts/
      maps/
      forms/
      common/
    pages/
      donor/
      ngo/
      volunteer/
      admin/
      auth/
    routes/
    hooks/
    services/
    context/
    types/
    utils/
    data/
    App.tsx
    main.tsx
    index.css

Keep reusable components separate.

Avoid putting the entire dashboard into one large component.

## 13. IMPLEMENTATION PHASES

Develop the application in the following phases.

Phase 1: Project Setup
- Initialize Vite + React + TypeScript.
- Configure Tailwind CSS.
- Install dependencies.
- Create the folder structure.
- Configure routing.
- Set up the design system.

Phase 2: Main Layout
- Create the sidebar.
- Create the header.
- Create reusable card components.
- Create responsive dashboard grid.

Phase 3: Donor Dashboard
- Hero section.
- Impact statistics.
- Donation chart.
- AI assessment card.
- Distribution map.
- Quick actions.
- Recent activities.
- Motivational banner.

Phase 4: Additional Pages
- My Donations.
- Add Donation.
- Track Orders.
- NGO Directory.
- Volunteer.
- Notifications.
- Analytics.
- Settings.

Phase 5: Role-Based Dashboards
- Donor.
- NGO.
- Volunteer.
- Admin.

Phase 6: Functional Interactions
- Navigation.
- Search.
- Filters.
- Forms.
- Modals.
- Notifications.
- Charts.
- Maps.

Phase 7: Responsive Optimization
- Desktop.
- Tablet.
- Mobile.

Phase 8: Final Testing
- Fix all layout issues.
- Fix TypeScript errors.
- Fix navigation errors.
- Check responsiveness.
- Check all buttons and interactions.
- Ensure consistent design across pages.

## 14. VERY IMPORTANT DEVELOPMENT RULES

1. First analyze the attached reference image carefully.
2. Recreate its exact visual structure before adding extra features.
3. Do not change the main dashboard layout.
4. Do not invent a new color scheme.
5. Do not use generic dashboard templates.
6. Do not create a static image instead of actual code.
7. Use reusable React components.
8. Use clean TypeScript.
9. Avoid unnecessary dependencies.
10. Do not leave nonfunctional buttons.
11. Do not use paid map APIs.
12. Use OpenStreetMap and React Leaflet.
13. Use realistic sample data.
14. Ensure the design is responsive.
15. Do not start the next phase until the current phase is implemented and tested.

## 15. MOST IMPORTANT: VISUAL ACCURACY

Compare the finished UI with the attached reference image.

Pay special attention to:

- Sidebar width and color.
- Header position.
- Hero card proportions.
- Food image position and size.
- Four impact cards.
- Three-column dashboard content.
- Chart appearance.
- AI assessment card.
- Map layout.
- Bottom three-card section.
- Typography.
- Shadows.
- Border radius.
- Padding and spacing.

The final desktop dashboard should closely reproduce the attached reference image at a 1536 × 1024 viewport.

**START NOW WITH PHASE 1 ONLY.**

First explain the project setup, folder structure, installation commands for Windows PowerShell, and required dependencies.

Then implement Phase 1, run the application, verify that it works, and wait for my approval before proceeding to Phase 2.