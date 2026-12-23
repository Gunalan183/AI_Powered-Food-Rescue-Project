# Fix: NGO Dashboard Not Showing Donations

## Issue
The NGO dashboard shows "No unmatched donations fit your requirements right now" even when donations exist.

## Root Cause Analysis
The matching service code in `backend/src/services/matchingService.js` is **already correctly configured**:
- ✓ The `isEligible()` function does NOT filter by food category
- ✓ The `requirementScore()` function only affects scoring (not filtering)
- ✓ Case-insensitive matching is implemented

## Database Status (Verified)
- ✓ 2 available donations exist
- ✓ 2 NGOs are properly configured
- ✓ NGOs are verified and have capacity

## Solution Steps

### 1. Restart the Backend Server
The old code might still be running in memory:

```powershell
# Stop any running backend process (Ctrl+C if running)
# Then restart:
cd backend
npm start
```

### 2. Clear Browser Cache and Restart Frontend
```powershell
# Terminal 1: Backend
cd backend
npm start

# Terminal 2: Frontend
cd frontend
npm run dev
```

### 3. Verify NGO User Account
Make sure you're logged in with an account that:
- Has role: `ngo`
- Is associated with an NGO profile
- The NGO has:
  - `verificationStatus`: `verified`
  - `availabilityStatus`: `available` (not `offline`)
  - `receivingCapacity` > 0

### 4. Test the API Directly
You can test if the backend is returning donations:

```bash
# Replace <YOUR_JWT_TOKEN> with your actual token from login
curl -H "Authorization: Bearer <YOUR_JWT_TOKEN>" http://localhost:5000/api/v1/matching/available
```

Expected response should contain donation objects with match scores.

### 5. Check Browser Console
Open browser DevTools (F12) and check the Console and Network tabs for:
- API call errors
- Authentication issues
- CORS errors

## Common Issues

### Issue: "NGO is not verified"
**Fix**: Update NGO verification status in database:
```javascript
// In MongoDB or through admin panel
db.ngos.updateOne(
  { _id: ObjectId("YOUR_NGO_ID") },
  { $set: { verificationStatus: "verified" } }
)
```

### Issue: "NGO is offline"
**Fix**: Update availability status:
```javascript
db.ngos.updateOne(
  { _id: ObjectId("YOUR_NGO_ID") },
  { $set: { availabilityStatus: "available" } }
)
```

### Issue: "NGO has no receiving capacity"
**Fix**: Set receiving capacity:
```javascript
db.ngos.updateOne(
  { _id: ObjectId("YOUR_NGO_ID") },
  { $set: { receivingCapacity: 100 } }
)
```

## Testing Script
Run the test script to check database status:
```bash
node test_ngo_donations.js
```

This will show:
- Number of available donations
- NGO configuration
- Eligibility status

## Next Steps
1. Restart backend server
2. Clear browser cache and reload
3. If still not working, check browser console for errors
4. Verify you're logged in with an NGO account
5. Check that the NGO profile meets all eligibility criteria

## Technical Details

### The `isEligible` Function (Already Fixed)
```javascript
export const isEligible = (donation, ngo) => {
  if (ngo.verificationStatus !== 'verified') return 'NGO is not verified'
  if (ngo.availabilityStatus === 'offline') return 'NGO is offline'
  if (!(ngo.receivingCapacity > 0)) return 'NGO has no receiving capacity'
  return null  // ✓ No food category filter!
}
```

### Scoring (Not Filtering)
The `requirementScore` function affects match percentage but doesn't filter:
- Matching food categories get higher scores
- Non-matching categories still appear with lower scores

---

**Status**: Code is correct. Issue is likely runtime/cache related.
