# About the App
The Student Finance Tracker helps students manage their daily expenses, track budgets, and see how much they spend in different categories such as Food, Books, Transport, and Entertainment.

Users can:
- Add and edit transactions
- Sort and search using regex patterns
- View spending stats and remaining budget
- Save their data locally in the browser (no sign-in needed)

## Data model
Transactions will be saved in localstorage like this:
{
  "id": "txn_001",
  "description": "Lunch",
  "amount": 12,
  "category": "Food",
  "date": "2025-09-25",
  "createdAt": "2025-09-25T10:00:00Z",
  "updatedAt": "2025-09-25T10:00:00Z"
}

### Wireframes
The app will have the following sections:
About Page – explains what the app does
Dashboard/Stats – shows total spending, caps, and top categories
Records Table – shows all your transactions
Add/Edit Form – allows adding or editing transactions
Settings Page – lets you set currency rates

#### A11y plan
- Semantic HTML elements (header, nav, main, section, footer)
- Keyboard-friendly navigation (Tab and Enter work everywhere)
- Visible focus indicators on buttons and links
- ARIA live region for updates (like “Record added!”)
- High contrast colors (dark text on light background)
- Skip-to-content link at the top of each page

##### Wireframes/sketches
https://drive.google.com/drive/folders/1rw0oMhB5KAAd1iMgYtDqR6GlEQQr_esC