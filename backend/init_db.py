"""
Database initialization script.
Creates the database if it doesn't exist and sets up all tables.
"""
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from sqlalchemy import create_engine
from database import Base
from models import Category, Salary, SalaryDeduction, Expense, MonthlySummary

# Database configuration
DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "user": "postgres",
    "password": "1234",
    "database": "postgres"  # Connect to default postgres DB first
}

TARGET_DB = "budget_system"

def create_database():
    """Create the database if it doesn't exist"""
    try:
        # Connect to PostgreSQL server (using default 'postgres' database)
        conn = psycopg2.connect(**DB_CONFIG)
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # Check if database exists
        cursor.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s",
            (TARGET_DB,)
        )
        exists = cursor.fetchone()
        
        if not exists:
            print(f"Creating database '{TARGET_DB}'...")
            cursor.execute(f'CREATE DATABASE {TARGET_DB}')
            print(f"Database '{TARGET_DB}' created successfully!")
        else:
            print(f"Database '{TARGET_DB}' already exists.")
        
        cursor.close()
        conn.close()
        return True
        
    except psycopg2.Error as e:
        print(f"Error creating database: {e}")
        return False

def create_tables():
    """Create all database tables"""
    try:
        # Connect to the target database
        database_url = f"postgresql://{DB_CONFIG['user']}:{DB_CONFIG['password']}@{DB_CONFIG['host']}:{DB_CONFIG['port']}/{TARGET_DB}"
        engine = create_engine(database_url)
        
        print("Creating database tables...")
        Base.metadata.create_all(bind=engine)
        print("Database tables created successfully!")
        
        engine.dispose()
        return True
        
    except Exception as e:
        print(f"Error creating tables: {e}")
        return False

if __name__ == "__main__":
    print("=" * 50)
    print("Budget System Database Initialization")
    print("=" * 50)
    
    # Step 1: Create database
    if not create_database():
        print("\nFailed to create database. Please check your PostgreSQL connection.")
        exit(1)
    
    # Step 2: Create tables
    if not create_tables():
        print("\nFailed to create tables. Please check your PostgreSQL connection.")
        exit(1)
    
    print("\n" + "=" * 50)
    print("Database initialization completed successfully!")
    print("=" * 50)
    print(f"\nDatabase: {TARGET_DB}")
    print(f"Host: {DB_CONFIG['host']}")
    print(f"User: {DB_CONFIG['user']}")
    print("\nYou can now run the FastAPI application:")
    print("  py -m uvicorn main:app --reload")
