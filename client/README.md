# Budget System Client

Next.js TypeScript client application for the Budget System API.

## Features

- **Categories Management**: Create, edit, and delete expense/deduction categories
- **Salary Tracking**: Manage salary records with deductions and automatic net pay calculation
- **Expense Management**: Record and track expenses by category
- **Monthly Summaries**: View monthly financial summaries
- **Charts & Analytics**: Visualize financial data with interactive charts
  - Expenses by category (Pie & Bar charts)
  - Monthly trends (Line chart)
  - Category expense trends

## Tech Stack

- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Chart library for data visualization
- **Axios**: HTTP client for API communication

## Setup Instructions

### 1. Install Dependencies

```bash
cd client
npm install
# or
yarn install
# or
pnpm install
```

### 2. Configure API URL

The API URL is configured in `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Make sure your FastAPI backend is running on `http://localhost:8000`.

### 3. Run Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
client/
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Dashboard/home page
│   ├── categories/        # Categories management
│   ├── salary/            # Salary management
│   ├── expenses/         # Expense tracking
│   ├── summaries/        # Monthly summaries
│   └── charts/           # Charts & analytics
├── components/            # React components
│   ├── Navbar.tsx
│   ├── CategoryForm.tsx
│   ├── CategoryList.tsx
│   ├── SalaryForm.tsx
│   ├── SalaryList.tsx
│   ├── ExpenseForm.tsx
│   └── ExpenseList.tsx
├── lib/                   # Utilities
│   └── api.ts            # API client functions
├── types/                 # TypeScript type definitions
│   └── index.ts
└── public/               # Static assets
```

## API Integration

The client communicates with the FastAPI backend through the API client in `lib/api.ts`. All API functions are organized by resource:

- `categoriesApi`: Category CRUD operations
- `salaryApi`: Salary management
- `expensesApi`: Expense tracking
- `summariesApi`: Monthly summaries
- `chartsApi`: Chart data endpoints

## Features Overview

### Dashboard
- Overview of current month's financial summary
- Quick access to all sections

### Categories
- Create and manage categories (expense, deduction, income types)
- Filter by category type
- Edit and delete categories

### Salary
- Add salary records with multiple deductions
- Automatic net pay calculation
- Filter by month and year
- View salary history

### Expenses
- Record expenses with categories
- Filter by month, year, and category
- View expense totals
- Edit and delete expenses

### Monthly Summaries
- View all monthly summaries
- Filter by year
- Display income, expenses, net income, and savings

### Charts
- Interactive pie and bar charts for expenses by category
- Monthly trend line chart (income, expenses, savings)
- Category-specific expense trends
- Filter by year

## Development

The application uses:
- **Next.js App Router** for routing
- **Server Components** by default, with `'use client'` for interactive components
- **Tailwind CSS** for styling
- **Recharts** for data visualization

## Notes

- Make sure the FastAPI backend is running before starting the client
- CORS is enabled on the backend to allow requests from `localhost:3000`
- All API calls are made to the backend URL specified in `NEXT_PUBLIC_API_URL`
