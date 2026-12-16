# MASTER UI DEVELOPMENT PROMPT – FOODRESCUE

## AI-Powered Food Rescue and Smart Distribution System

### 1. YOUR ROLE

Act as a Senior UI/UX Designer and Expert React.js Frontend Developer.

I have attached a UI reference image containing multiple screens of my FoodRescue project.

Your task is to recreate the attached design as a real, responsive, fully functional React application.

**The attached image is the source of truth for the UI design.**

Reproduce its visual identity, layout, spacing, proportions, typography, card styles, colors, navigation, and component arrangements as closely as possible.

Do not create a generic dashboard.
Do not reuse the previous blue-and-green design.
Do not introduce a different design system.

### 2. TECHNOLOGY STACK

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

Use mock data initially. Keep the architecture ready for future Node.js, Express.js, MongoDB Atlas, Python FastAPI, and AI service integration.

### 3. OFFICIAL DESIGN SYSTEM

Use the following design direction.

**Design style:** Minimal, modern, elegant, warm, professional SaaS dashboard.

**Primary colors:**
- Forest Green: #145638
- Deep Green: #064B35
- Leaf Green: #267A4C
- Lime Green: #B9ED58
- Cream Background: #EFE5CE
- Card Background: #FFFCF5
- Soft Beige: #F5EFDF
- Main Text: #172D22
- Secondary Text: #718071

Additional accents:
- Blue: #68A7E8
- Orange: #F5A83B
- Coral: #EC735A
- Purple: #A88BE5

**Visual rules:**
- Warm cream background.
- Dark forest-green navigation sidebar.
- Lime-green active navigation item.
- White and warm off-white cards.
- Subtle borders and shadows.
- Small, consistent rounded corners.
- Minimal gradients.
- Compact professional typography.
- Soft pastel icon backgrounds.
- Clean data visualizations.

Avoid excessive shadows, oversized headings, glassmorphism, neon colors, and unnecessary decorative effects.

### 4. MAIN APPLICATION STRUCTURE

Build the following screens:

1. Landing Page
2. Donor Dashboard
3. NGO Dashboard
4. Volunteer Dashboard
5. Admin Dashboard
6. Add Food Donation
7. Pickup and Delivery Route
8. AI Food Assessment Result
9. Notifications

The attached image shows these screens in a combined visual showcase. Build each screen as an individual React page.

### 5. LANDING PAGE

Recreate the landing page shown in the reference image.

Header:
- FoodRescue logo.
- Home.
- About.
- How It Works.
- Features.
- Impact.
- Login button.
- Register button.

Hero section:
- Left side: Text content.
- Right side: Food rescue visual.
- Small label: AI Community Powered.
- Heading: AI-Powered Food Rescue.
- Subtitle: Reduce Food Waste. Feed the Needy.
- Description explaining the connection between donors, NGOs, and volunteers.
- Donate Food button.
- Learn More button.

Below the hero:
- Food Rescued: 2.5K+
- People Helped: 1M+
- NGOs Partnered: 5K+
- Volunteers: 50K+

How It Works:
1. Donate Food.
2. Match with NGOs.
3. Assign Volunteers.
4. Feed the Needy.

Use the warm cream background, green accents, compact statistics cards, and split hero layout from the reference.

### 6. DONOR DASHBOARD

This is the primary dashboard.

Sidebar:
- FoodRescue logo.
- Dashboard.
- My Donations.
- Add Donation.
- Track Orders.
- History.
- Notifications.
- Profile.
- Logout.

Use a dark forest-green sidebar with lime-green active navigation.

Header:
- Welcome back, Rahul.
- Notification icon.
- Profile avatar.
- Donor role.

Statistics:
- Total Donations: 12.
- Active: 3.
- Completed: 8.
- Food Rescued: 245 kg.

Main content:

A. Your Recent Donations
- Fresh Vegetables.
- Cooked Rice.
- Fruits Basket.
- Food quantity and donation date.
- Donation status badges.
- View All action.

B. Donation Impact
- Circular donut chart.
- Delivered: 65%.
- In Progress: 25%.
- Pending: 10%.

C. Motivational Banner
- Text: Your generosity is making a difference!
- Description: Together we build a hunger-free community.
- Green decorative illustration.

Keep the layout compact and closely aligned with the reference image.

### 7. NGO DASHBOARD

Sidebar:
- Dashboard.
- Received Donations.
- Request Pickup.
- My Profile.
- Notifications.
- Logout.

Header:
- Welcome, Hope Foundation!
- NGO profile.
- Notification icon.

Statistics:
- Available Donations: 18.
- Received This Month: 125 kg.
- Active Pickups: 2.

Main sections:

A. Nearby Donations
- Fresh Vegetables.
- Cooked Food.
- Fruits.
- Quantity.
- Distance.
- Accept button.

B. Our Impact
- Total Food Received: 125 kg.
- Weekly food distribution bar chart.

C. Active Pickups
- Pickup ID.
- Food information.
- Delivery destination.
- Pickup status.

Use the same cream and forest-green design system.

### 8. VOLUNTEER DASHBOARD

Sidebar:
- Dashboard.
- My Tasks.
- My Routes.
- Profile.
- Notifications.
- Logout.

Header:
- Welcome, Aman!
- Volunteer profile.

Statistics:
- Assigned Tasks: 2.
- Completed: 10.
- Total Distance: 45 km.

Main sections:

A. Your Next Task
- Food image.
- Pickup from: Green Hotel.
- Deliver to: Hope Foundation.
- Estimated Time: 30 min.
- View Route button.

B. Live Route
- Map visualization.
- Donor location.
- Volunteer location.
- NGO destination.
- Route line.
- Live status.

C. Today's Schedule
- Pickup schedule.
- Delivery schedule.
- Pickup location.
- Destination.

### 9. ADMIN DASHBOARD

Sidebar:
- Dashboard.
- User Management.
- NGO Verification.
- Volunteer Management.
- Donations.
- Analytics.
- Reports.
- Settings.
- Logout.

Header:
- System Overview.
- Admin profile.
- Notification icon.

Statistics:
- Total Users: 12,450.
- Total Donations: 8,750 kg.
- Active Pickups: 28.
- Completed: 7,892.

Main sections:

A. Food Donation Trends
- Green solid line for donations.
- Orange dotted line for deliveries.
- Monthly chart.
- Recharts implementation.

B. Food Category Distribution
- Donut chart.
- Vegetables: 40%.
- Fruits: 30%.
- Cooked Food: 20%.
- Others: 10%.

C. Recent Activities
- New donation received.
- NGO verified.
- Pickup completed.
- Volunteer joined.

### 10. ADD FOOD DONATION PAGE

Recreate the separate donation form shown in the reference.

Include:

- Back to Dashboard.
- Page title: Add Food Donation.
- Food image upload area.
- Food Name.
- Category.
- Quantity.
- Unit.
- Preparation Date.
- Best Before.
- Pickup Address.
- Storage Condition.
- Submit Donation button.

Design:
- Cream background.
- White form card.
- Green borders.
- Rounded input fields.
- Clear labels.
- Small form controls.
- Full-width green submit button.

Functional requirements:
- Drag-and-drop image upload.
- Image preview.
- Required field validation.
- Date validation.
- Form submission feedback.

### 11. PICKUP AND DELIVERY ROUTE PAGE

Create a full route visualization page.

Include:
- Page title: Pickup and Delivery Route.
- Live badge.
- Large map.
- Donor marker.
- Volunteer marker.
- NGO marker.
- Connected route line.

Below the map, display:
- Distance: 8.5 km.
- Estimated Time: 25 min.
- Volunteer: Aman K.
- Pickup status.
- Arrival time.
- Full Route button.

Use:
- React Leaflet.
- OpenStreetMap.
- OSRM for road routing.
- Haversine for approximate straight-line distance.

Do not use Google Maps or paid map APIs.

### 12. AI FOOD ASSESSMENT RESULT PAGE

Recreate the AI assessment card from the reference.

Include:

- Page title: AI Food Assessment.
- Food image.
- Assessment status: Fresh-Looking.
- Confidence: 92%.
- Quality checks.
- Colour and texture.
- Visible spoilage.
- Packaging condition.
- Estimated shelf life.
- Priority: High.
- Continue button.

Use green assessment indicators and a clean white card.

IMPORTANT:
Visual AI assessment cannot independently establish food safety. Display a human verification requirement and food safety disclaimer. Never claim that a food item is safe solely because of image classification.

### 13. NOTIFICATIONS PAGE

Include:

- Page title: Notifications.
- Mark All Read action.
- New donation nearby.
- Your pickup is assigned.
- Delivery completed.
- NGO verified.
- Weekly impact report.

Each notification should contain:
- Relevant icon.
- Notification title.
- Short description.
- Timestamp.
- Read/unread indicator.

### 14. REUSABLE COMPONENTS

Build reusable components for:

- Sidebar.
- Header.
- StatisticsCard.
- DonationCard.
- StatusBadge.
- ChartCard.
- MapCard.
- NotificationItem.
- ActivityTimeline.
- FormInput.
- PageHeader.
- ProfileDropdown.
- Modal.
- LoadingSpinner.
- EmptyState.

Keep all pages consistent with the attached reference.

### 15. FUNCTIONAL REQUIREMENTS

Implement:

- React Router navigation.
- Sidebar active states.
- Profile dropdown.
- Notification dropdown.
- Search functionality.
- Donation form validation.
- Image preview.
- Donation status filters.
- Functional action buttons.
- Charts with tooltips.
- Interactive maps.
- Toast notifications.
- Modal dialogs.
- Responsive layout.

Use mock data but structure the services for future API integration.

### 16. FOLDER STRUCTURE

frontend/
  src/
    assets/
      images/
      icons/
    components/
      layout/
      common/
      dashboard/
      forms/
      charts/
      maps/
    pages/
      LandingPage/
      DonorDashboard/
      NGODashboard/
      VolunteerDashboard/
      AdminDashboard/
      AddDonation/
      PickupRoute/
      AIAssessment/
      Notifications/
    routes/
    services/
    hooks/
    context/
    types/
    utils/
    data/
    App.tsx
    main.tsx
    index.css

### 17. RESPONSIVE DESIGN

Desktop:
- Match the attached image's dashboard proportions.
- Sidebar on the left.
- Compact dashboard cards.
- Multi-column layouts.

Tablet:
- Responsive grid.
- Sidebar collapsible.
- Charts and maps resize.

Mobile:
- Mobile navigation drawer.
- Single-column layouts.
- Responsive forms.
- Stacked cards.
- No horizontal overflow.

### 18. IMPLEMENTATION PHASES

Phase 1: Project setup and dependencies.

Phase 2: Design system, typography, colors, and global CSS.

Phase 3: Sidebar and header components.

Phase 4: Landing page.

Phase 5: Donor dashboard.

Phase 6: NGO dashboard.

Phase 7: Volunteer dashboard.

Phase 8: Admin dashboard.

Phase 9: Add Food Donation page.

Phase 10: Pickup and Delivery Route page.

Phase 11: AI Food Assessment page.

Phase 12: Notifications page.

Phase 13: Routing and functional interactions.

Phase 14: Responsive optimization.

Phase 15: Final visual comparison and testing.

### 19. STRICT DEVELOPMENT INSTRUCTIONS

- Analyze the attached reference image before coding.
- Use the latest attached image as the only primary UI reference.
- Match the warm cream and forest-green color palette.
- Match the compact dashboard layout.
- Maintain consistent spacing and typography.
- Use professional Lucide icons.
- Use realistic images.
- Do not use screenshots as page backgrounds.
- Build every section using real React components.
- Do not leave placeholder pages.
- Do not create unnecessary components.
- Do not modify the design without a good reason.
- Ensure all buttons have working interactions.
- Run the application and resolve errors before completing each phase.

### 20. START DEVELOPMENT

Start with Phase 1 only.

First:
1. Analyze the reference image.
2. Explain the frontend architecture.
3. Provide Windows PowerShell setup commands.
4. Install required dependencies.
5. Create the folder structure.
6. Configure Vite, TypeScript, and Tailwind CSS.
7. Run the application and verify the setup.

Then stop and wait for my approval before beginning Phase 2.

**FINAL GOAL:** Recreate the attached FoodRescue UI as a professional, responsive, multi-role React application with maximum visual similarity to the reference image.