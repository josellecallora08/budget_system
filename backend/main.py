from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import categories, salary, expenses, summaries, charts, computation

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Budget System API",
    description="A comprehensive budget management system with salary tracking, expenses, and analytics",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify actual origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(categories.router)
app.include_router(salary.router)
app.include_router(expenses.router)
app.include_router(summaries.router)
app.include_router(charts.router)
app.include_router(computation.router)

@app.get("/")
def root():
    return {
        "message": "Budget System API",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "categories": "/categories",
            "salary": "/salary",
            "expenses": "/expenses",
            "summaries": "/summaries",
            "charts": "/charts",
            "salary-computation": "/compute/salary"
        }
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
