# MASTER PROJECT DEVELOPMENT PROMPT

## Project Title
AI-Powered Food Rescue and Smart Distribution System

## 1. ROLE AND RESPONSIBILITY

Act as a Senior Full-Stack Developer, AI/ML Engineer, UI/UX Designer, Database Architect and Software Testing Engineer.

Your responsibility is to design, develop, test and deploy a complete production-style academic project named:

**AI-Powered Food Rescue and Smart Distribution System**

Build the application phase by phase. Do not generate incomplete code, fake functionality or static-only dashboards.

Every feature must be connected to the backend and database wherever applicable.

The application must have a modern, professional, responsive user interface.

Explain each implementation step clearly and provide complete working code.

---

## 2. PROJECT OVERVIEW

Problem Statement:

Large quantities of edible food are wasted by hotels, restaurants, marriage halls, events, canteens and households. At the same time, many people struggle to access sufficient food.

Existing food donation processes depend on phone calls, manual coordination and social media communication.

There is no efficient centralized system for checking food condition, identifying nearby NGOs, assigning volunteers and coordinating food collection within a safe time limit.

Proposed Solution:

Develop an AI-powered food rescue platform that connects:

1. Food Donors
2. NGOs / Food Banks
3. Volunteers
4. Administrators

The system must use AI-assisted food condition assessment, intelligent NGO matching, volunteer assignment, route planning and food demand forecasting.

Main Objective:

Move available surplus food to people in need quickly, efficiently and responsibly while reducing food wastage.

---

## 3. TECHNOLOGY STACK

### Frontend
- React.js
- Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- React Router DOM
- Axios
- Recharts
- Lucide React
- React Leaflet

### Backend
- Node.js
- Express.js
- REST APIs
- JWT Authentication
- bcrypt
- Socket.IO
- Multer
- Mongoose

### Database
- MongoDB Atlas
- MongoDB
- Mongoose ODM

### AI/ML Backend
- Python
- FastAPI
- TensorFlow / Keras
- OpenCV
- Scikit-learn
- NumPy
- Pandas
- Pillow

### Map and Route Planning
- OpenStreetMap
- OSRM (Open Source Routing Machine)
- React Leaflet
- Geopy
- Haversine Formula

IMPORTANT:
Do not use Google OR-Tools.
Do not require paid Google Maps APIs.
Use OpenStreetMap for map visualization and OSRM for road route calculations.
Use Haversine distance calculations as a fallback.
Implement NGO matching and volunteer assignment using application-side scoring algorithms.

### Image Storage
- Cloudinary
- Multer

### Deployment
- Frontend: Vercel
- Node.js Backend: Render
- Python AI Service: Render
- Database: MongoDB Atlas

---

# 4. USER ROLES

Implement four separate roles.

### A. FOOD DONOR

Donors can:
- Register and log in.
- Manage their profile.
- Add surplus food donations.
- Upload food photographs.
- Enter food name and category.
- Enter food quantity.
- Specify preparation date and time.
- Specify food type: Vegetarian / Non-Vegetarian.
- Enter storage conditions.
- Provide pickup address.
- Share geographical location.
- View AI assessment results.
- View assigned NGO.
- Track pickup status.
- View donation history.
- Cancel eligible donations.
- Receive notifications.

### B. NGO / FOOD BANK

NGOs can:
- Register and submit organization details.
- Upload organization verification documents.
- Manage NGO profiles.
- Specify service locations.
- Specify food requirements.
- Specify available receiving capacity.
- View nearby food donations.
- Accept or reject donation requests.
- View food quantity and condition.
- Request volunteer pickup.
- Track assigned volunteers.
- Update received food status.
- View donation history.
- View distribution records.
- Receive notifications.

NGO verification must be controlled by the administrator.

### C. VOLUNTEER

Volunteers can:
- Register and log in.
- Manage personal profiles.
- Set availability status.
- Share location with permission.
- View available pickup tasks.
- Accept assigned tasks.
- View donor pickup details.
- View NGO delivery details.
- Open optimized route maps.
- Update pickup status.
- Update delivery status.
- Upload pickup and delivery proof.
- View completed tasks.
- Receive notifications.

### D. ADMINISTRATOR

Admin can:
- View overall system statistics.
- Manage donors.
- Manage NGOs.
- Verify NGO registrations.
- Manage volunteers.
- Manage food donations.
- Monitor active pickups.
- Monitor completed deliveries.
- View AI assessment results.
- View food demand predictions.
- View surplus predictions.
- Manage user reports.
- View system activity.
- Manage categories.
- View analytics and reports.

Create a protected administrator dashboard.

---

# 5. PHASE-BY-PHASE DEVELOPMENT

IMPORTANT DEVELOPMENT RULE:

Implement one phase at a time.

After completing each phase:
1. Explain what was implemented.
2. Show the created folder structure.
3. Provide the commands to run the application.
4. Test the implemented functionality.
5. Identify and fix errors.
6. Confirm that the phase is working.
7. Wait for my approval before proceeding to the next phase.

Do not skip phases.

Do not rewrite working code unnecessarily.

Keep the existing architecture and naming conventions consistent.

---

# PHASE 1: PROJECT INITIALIZATION AND ARCHITECTURE

Create the complete project structure.

Use a monorepo structure:

food-rescue-system/
│
├── frontend/
│
├── backend/
│
├── ai-service/
│
├── datasets/
│
├── documentation/
│
├── .gitignore
│
└── README.md

Frontend setup:
- React
- Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- React Router
- Axios
- Recharts
- React Leaflet
- Lucide React

Backend setup:
- Node.js
- Express
- MongoDB
- Mongoose
- JWT
- bcrypt
- Socket.IO
- Cloudinary

AI service setup:
- Python virtual environment
- FastAPI
- TensorFlow
- OpenCV
- Scikit-learn
- NumPy
- Pandas

Create separate environment files.

Generate:
- frontend/.env.example
- backend/.env.example
- ai-service/.env.example

Create reusable API configuration files.

Create a centralized error-handling system.

Create a professional README.md.

Do not expose API credentials in frontend code.

---

# PHASE 2: UI/UX DESIGN AND FRONTEND DEVELOPMENT

Develop a professional food donation platform.

Design inspiration:
- Modern SaaS dashboard
- Food rescue platforms
- Non-profit organization websites
- Modern logistics dashboards

Design requirements:
- Clean white background.
- Green primary color.
- Soft neutral backgrounds.
- Rounded cards.
- Professional typography.
- Consistent spacing.
- Responsive layouts.
- Modern icons.
- Attractive charts.
- Smooth but subtle animations.
- Clear navigation.

Suggested color palette:
- Primary: #16A34A
- Secondary: #15803D
- Background: #F8FAFC
- Text: #0F172A
- Warning: #F59E0B
- Danger: #DC2626

Create the following public pages:

1. Landing Page
2. About Us
3. How It Works
4. Features
5. Contact Us
6. Login
7. Register
8. Forgot Password

Landing Page sections:

- Navigation bar
- Hero section
- Food donation call-to-action
- Statistics section
- How it works
- Platform features
- Impact section
- Partner NGOs
- Testimonials
- Footer

Create separate responsive dashboard layouts for:

- Donor Dashboard
- NGO Dashboard
- Volunteer Dashboard
- Admin Dashboard

Use reusable components.

Do not create every dashboard in a single component.

Use proper component organization and routing.

At this phase, create the UI with realistic mock data. Prepare reusable API integration services for later phases.

---

# PHASE 3: DATABASE DESIGN AND BACKEND DEVELOPMENT

Configure MongoDB Atlas.

Create the following Mongoose models:

1. User
2. NGO
3. Volunteer
4. FoodDonation
5. DonationRequest
6. PickupAssignment
7. Delivery
8. Notification
9. FoodAssessment
10. DemandPrediction
11. SurplusPrediction
12. Feedback
13. ActivityLog

Important database fields:

User:
- name
- email
- password
- phone
- role
- address
- location
- profileImage
- isVerified
- isActive
- createdAt

FoodDonation:
- donorId
- foodName
- foodCategory
- quantity
- unit
- foodType
- preparationDate
- preparationTime
- storageCondition
- image
- pickupAddress
- location
- freshnessScore
- urgencyLevel
- safeHandlingStatus
- status
- createdAt

NGO:
- userId
- organizationName
- registrationNumber
- address
- location
- serviceRadius
- foodRequirements
- receivingCapacity
- verificationStatus
- availabilityStatus

Volunteer:
- userId
- vehicleType
- currentLocation
- availabilityStatus
- assignedTasks
- completedTasks

PickupAssignment:
- donationId
- donorId
- ngoId
- volunteerId
- pickupLocation
- deliveryLocation
- estimatedDistance
- estimatedDuration
- routeCoordinates
- assignmentStatus
- pickupTime
- deliveryTime

Implement:
- MongoDB connection
- Models
- Controllers
- Routes
- Middleware
- Validation
- Error handling
- Authentication middleware
- Role-based authorization

---

# PHASE 4: AUTHENTICATION AND USER MANAGEMENT

Implement complete authentication.

Features:
- User registration
- Login
- Logout
- Password hashing using bcrypt
- JWT access authentication
- Protected routes
- Role-based authorization
- Profile management
- Password reset flow
- Email verification where configured

Users must be redirected to their respective dashboards based on roles.

Never allow users to access unauthorized dashboards.

Create test accounts for all four roles.

Do not hardcode insecure production credentials.

---

# PHASE 5: FOOD DONATION MANAGEMENT

Develop the complete food donation workflow.

Donor form:

- Food name
- Food category
- Food quantity
- Quantity unit
- Vegetarian / Non-Vegetarian
- Food preparation date
- Food preparation time
- Storage conditions
- Food photograph
- Pickup address
- Location coordinates
- Additional description

Upload images to Cloudinary.

Implement:
- Create donation
- View donation
- Edit eligible donation
- Delete or cancel eligible donation
- Donation status management
- Donation history
- Donation search
- Category filtering
- Quantity filtering

Donation statuses:

- Pending Assessment
- Available
- Matched
- Accepted
- Volunteer Assigned
- Pickup in Progress
- Picked Up
- Delivered
- Completed
- Cancelled
- Expired
- Rejected

Add proper validation.

Do not allow expired or rejected donations to be assigned.

---

# PHASE 6: AI-BASED FOOD CONDITION ASSESSMENT

Develop a separate Python FastAPI AI service.

The donor uploads a food image.

The AI service should:
1. Receive the uploaded image.
2. Validate the image.
3. Preprocess it using OpenCV.
4. Run the trained food image classification model.
5. Return the predicted visual condition.
6. Calculate a confidence score.
7. Return the result to the Node.js backend.

Use TensorFlow/Keras for CNN-based classification.

Suggested initial visual categories:
- Fresh-looking
- Visibly deteriorated
- Uncertain

Use a suitable food image dataset.

Do not claim that image classification can prove food safety.

Combine visual assessment with:
- Preparation time
- Storage conditions
- Food category
- Human verification
- Applicable food safety rules

Develop a freshness priority score for scheduling and review.

Return structured results:

{
  "prediction": "Fresh-looking",
  "confidence": 0.91,
  "priority": "High",
  "requiresHumanVerification": true,
  "message": "Visual screening completed. Food safety must be verified separately."
}

These are example response fields, not predetermined model predictions.

IMPORTANT:
Do not fabricate model accuracy.

If no trained model exists, create a clearly labelled development/demo mode.

Do not pretend that a mock prediction is a real AI prediction.

Create:
- Model training scripts
- Dataset preprocessing
- Training and validation
- Model evaluation
- Model saving
- Prediction API
- API integration with Node.js

---

# PHASE 7: SMART NGO MATCHING SYSTEM

Develop an intelligent NGO matching algorithm.

When a food donation becomes available:

1. Retrieve nearby verified NGOs.
2. Check their current receiving capacity.
3. Check their food requirements.
4. Calculate geographical distance.
5. Check food category compatibility.
6. Check the remaining handling time.
7. Calculate matching scores.
8. Rank suitable NGOs.

Use these matching factors:

- Distance
- NGO capacity
- Food requirements
- NGO availability
- Food category compatibility
- Remaining safe handling time

Create a weighted scoring algorithm.

Example scoring concept:

Matching Score =
Distance Score +
Capacity Score +
Food Requirement Score +
Availability Score +
Time Priority Score

Normalize the scores to 0–100.

Make weights configurable.

Exclude:
- Unverified NGOs
- Inactive NGOs
- NGOs without available capacity
- NGOs that cannot accept the food category

Display the top suitable NGOs.

Allow the donor or authorized system workflow to confirm a match.

Do not automatically guarantee a donation is suitable merely because an NGO is nearby.

---

# PHASE 8: VOLUNTEER ASSIGNMENT SYSTEM

Develop volunteer assignment functionality.

Requirements:

- Find available volunteers.
- Check their current location.
- Check task availability.
- Check vehicle type where relevant.
- Calculate distance to donor.
- Evaluate delivery feasibility.
- Rank suitable volunteers.
- Assign a volunteer.
- Send notifications.

Implement task statuses:

- Assigned
- Accepted
- Rejected
- Going to Pickup
- Arrived at Pickup
- Food Collected
- Going to NGO
- Delivered
- Completed

Allow administrators to reassign volunteers.

Prevent one unavailable volunteer from receiving conflicting assignments.

---

# PHASE 9: FREE MAP AND ROUTE PLANNING

Do not use Google OR-Tools.

Do not depend on paid Google Maps APIs.

Use:

- OpenStreetMap
- OSRM
- React Leaflet
- Geopy
- Haversine Formula

Frontend:
Use React Leaflet to display maps.

Display:
- Donor location
- NGO location
- Volunteer location
- Pickup marker
- Delivery marker
- Route polyline

Backend:
Use Haversine to calculate approximate geographical distance.

Use OSRM routing API to retrieve road routes.

Use the OSRM route service to calculate:
- Road distance
- Estimated travel duration
- Route coordinates

For multiple stops, use OSRM trip functionality when suitable.

Develop application-side stop selection and volunteer assignment logic.

Implement fallback handling when the OSRM service is unavailable.

Clearly distinguish straight-line distance from actual road distance.

Use configurable OSRM base URLs.

Do not assume public OSRM servers offer unlimited production usage.

Do not claim live vehicle tracking unless location updates are actually implemented with user permission.

---

# PHASE 10: FOOD DEMAND AND SURPLUS FORECASTING

Develop forecasting functionality using Python and Scikit-learn.

Demand Forecasting:

Predict future food requirements using:
- Historical donation data
- NGO demand history
- Food categories
- Donation quantities
- Date and seasonal patterns

Surplus Forecasting:

Estimate potential food surplus using:
- Previous donation records
- Food categories
- Donation quantities
- Historical trends
- Event-related records when available

Use:
- Pandas
- NumPy
- Scikit-learn
- Random Forest Regression or suitable regression models

Implement:
- Dataset preparation
- Feature engineering
- Training
- Evaluation
- Prediction
- API integration

Show:
- Predicted demand
- Predicted surplus
- Food category trends
- Historical comparisons
- Forecast charts

Do not fabricate prediction accuracy.

If insufficient historical data exists, display a clearly labelled sample-data mode and explain the limitation.

---

# PHASE 11: REAL-TIME NOTIFICATIONS AND TRACKING

Use Socket.IO.

Implement real-time notifications for:

- New food donation
- NGO match found
- Donation accepted
- Volunteer assigned
- Pickup started
- Food collected
- Food delivered
- Donation completed
- Donation cancelled

Create a notification center.

Implement unread and read status.

Display notifications in the correct user dashboard.

For location tracking, request volunteer permission and transmit location updates only when necessary for active assignments.

---

# PHASE 12: ADMIN DASHBOARD AND ANALYTICS

Develop a comprehensive administrator dashboard.

Dashboard statistics:

- Total Users
- Total Donors
- Total NGOs
- Verified NGOs
- Total Volunteers
- Total Donations
- Available Donations
- Completed Donations
- Active Pickups
- Pending Requests
- Total Food Rescued

Charts:
- Monthly donations
- Food category distribution
- Donation completion trends
- NGO performance
- Volunteer activity
- Food demand trends
- Surplus forecasting

Admin modules:

1. Dashboard
2. User Management
3. NGO Verification
4. Volunteer Management
5. Donation Management
6. Pickup Monitoring
7. AI Assessment Monitoring
8. Demand Analytics
9. Surplus Analytics
10. Reports
11. Feedback Management
12. System Settings

All statistics must come from actual database records.

Do not use hardcoded dashboard numbers after backend integration.

---

# PHASE 13: TESTING AND SECURITY

Test all major functionalities.

Frontend:
- Responsive design
- Form validation
- Protected routes
- API integration
- Error states
- Loading states

Backend:
- Authentication
- Authorization
- Input validation
- API response validation
- Database operations
- File uploads
- Rate limiting

AI:
- Image validation
- Model prediction
- Model loading
- Prediction response
- Invalid image handling

Route planning:
- Valid coordinates
- Invalid coordinates
- OSRM failure
- Fallback distance calculation

Security:
- Password hashing
- JWT validation
- Role-based access
- Secure environment variables
- File type validation
- File size limits
- Rate limiting
- CORS configuration
- MongoDB query validation

Create API documentation using Swagger/OpenAPI.

Write meaningful tests for important business logic.

---

# PHASE 14: FINAL INTEGRATION AND DEPLOYMENT

Integrate all modules.

Ensure the complete workflow works:

1. Donor registers.
2. Donor uploads surplus food.
3. Image is uploaded to Cloudinary.
4. AI assesses visible food condition.
5. System checks handling information.
6. System identifies suitable NGOs.
7. NGO accepts the donation.
8. Volunteer is assigned.
9. Route is generated using OSRM.
10. Volunteer collects food.
11. Volunteer delivers food.
12. NGO confirms receipt.
13. Donation is marked completed.
14. Admin dashboard updates automatically.
15. Historical data becomes available for forecasting.

Deployment:

Frontend:
Deploy React application to Vercel.

Backend:
Deploy Express API to Render.

AI:
Deploy FastAPI service to Render.

Database:
Configure MongoDB Atlas.

Storage:
Configure Cloudinary.

Configure all production environment variables.

Ensure frontend, backend and AI services communicate correctly.

Provide:
- README.md
- Installation instructions
- Environment configuration
- API documentation
- Database structure
- System architecture
- Screenshots
- Testing documentation
- Deployment instructions

---

# 6. IMPORTANT DEVELOPMENT RULES

1. Develop the application phase by phase.
2. Never skip a phase.
3. Never generate only frontend mockups and claim the project is complete.
4. Every major button must perform its intended action.
5. Every form must have proper validation.
6. Connect the database to all applicable modules.
7. Use reusable components.
8. Maintain clean code and proper folder structures.
9. Do not expose credentials.
10. Do not fabricate AI predictions or model accuracy.
11. Clearly distinguish demo data from actual data.
12. Handle API failures properly.
13. Keep the UI responsive.
14. Explain commands before asking me to execute them.
15. Do not delete or overwrite working code without a reason.
16. Do not move to the next phase until the current phase is tested and approved.
17. If a library or API requires a paid subscription, identify it and provide a free alternative before implementation.
18. Keep all technologies and modules integrated with the original project architecture.

# 7. FIRST TASK

Start with PHASE 1 only.

First:
- Explain the architecture.
- Show the complete folder structure.
- Provide installation commands for Windows PowerShell.
- Initialize the frontend, backend and AI service.
- Create the environment example files.
- Install the required dependencies.
- Create the initial working application.

After Phase 1 is complete, test the application and wait for my approval.

Do not start Phase 2 automatically.

Build this project as a complete, working, professional academic software project.