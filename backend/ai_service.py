"""
AI Service for Budget Analysis using Groq API
Provides intelligent feedback on budget planning and expense suggestions
"""

import os
from openai import OpenAI
from typing import Dict, List, Any
import json
import re
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
# Initialize Groq client with API key   
def get_groq_client():
    """Initialize and return Groq OpenAI client"""
    if not GROQ_API_KEY:
        raise ValueError("GROQ_API_KEY environment variable is not set")
    
    client = OpenAI(api_key=GROQ_API_KEY,
        base_url="https://api.groq.com/openai/v1",
    )
    return client


def _normalize_expense_name(name: str) -> str:
    """Normalize expense name for comparison (lowercase, remove extra spaces, remove common words)"""
    normalized = name.lower().strip()
    # Remove common prefixes/suffixes
    normalized = re.sub(r'^(monthly\s+|monthly\s+)?', '', normalized)
    normalized = re.sub(r'\s+(monthly|per month|pm)$', '', normalized)
    return normalized


def _filter_existing_expenses(questions: List[str], existing_expenses: List[str]) -> List[str]:
    """
    Filter out expense questions that match existing expenses
    
    Args:
        questions: List of expense question strings
        existing_expenses: List of existing expense names (normalized)
    
    Returns:
        Filtered list of questions that don't match existing expenses
    """
    filtered = []
    for question in questions:
        # Extract potential expense names from the question
        # Remove common question prefixes
        question_text = question.lower()
        question_text = re.sub(r'^(have you (included|budgeted for|considered|remembered|forgotten|thought about)\s*)?', '', question_text)
        question_text = re.sub(r'^(did you (remember|include|budget for|consider|forget)\s*)?', '', question_text)
        question_text = re.sub(r'^(do you have\s*)?', '', question_text)
        question_text = re.sub(r'\?$', '', question_text).strip()
        
        # Check if any existing expense matches
        matches_existing = False
        for existing in existing_expenses:
            existing_normalized = _normalize_expense_name(existing)
            question_normalized = _normalize_expense_name(question_text)
            
            # Check for exact match or if existing expense name appears in question
            if (existing_normalized == question_normalized or 
                existing_normalized in question_normalized or 
                question_normalized in existing_normalized):
                matches_existing = True
                break
            
            # Check for word-level matches (e.g., "rent" matches "monthly rent")
            existing_words = set(existing_normalized.split())
            question_words = set(question_normalized.split())
            # If there's significant overlap, consider it a match
            if existing_words and question_words:
                overlap = existing_words.intersection(question_words)
                # If 50% or more words overlap, consider it a match
                if len(overlap) >= min(len(existing_words), len(question_words)) * 0.5:
                    matches_existing = True
                    break
        
        if not matches_existing:
            filtered.append(question)
    
    return filtered


def analyze_budget(
    net_pay: float,
    expenses: List[Dict[str, Any]],
    total_expenses: float,
    savings: float,
    savings_rate: float
) -> Dict[str, Any]:
    """
    Analyze budget using AI and provide feedback and expense suggestions
    
    Args:
        net_pay: Monthly net pay after deductions
        expenses: List of expenses with name and amount
        total_expenses: Total monthly expenses
        savings: Remaining savings after expenses
        savings_rate: Percentage of income saved
    
    Returns:
        Dictionary containing AI feedback and suggestions
    """
    client = get_groq_client()
    
    # Extract existing expense names (normalized for comparison)
    existing_expense_names = [exp['name'].lower().strip() for exp in expenses]
    existing_expense_names_str = ", ".join([exp['name'] for exp in expenses])
    
    # Prepare expense list for context
    expense_list = "\n".join([f"- {exp['name']}: ₱{exp['amount']:,.2f}" for exp in expenses])
    
    # Create prompt for budget analysis
    prompt = f"""You are a financial advisor helping someone with their monthly budget in the Philippines (PHP currency).

Budget Summary:
- Monthly Net Pay: ₱{net_pay:,.2f}
- Total Monthly Expenses: ₱{total_expenses:,.2f}
- Remaining Savings: ₱{savings:,.2f}
- Savings Rate: {savings_rate:.1f}%

Current Expenses (ALREADY INCLUDED - DO NOT SUGGEST THESE):
{expense_list}

IMPORTANT: The user has already included these expenses: {existing_expense_names_str}
Do NOT suggest any of these expenses. Only suggest expenses that are NOT in the list above.

Please provide:
1. A brief assessment of their current budget situation (2-3 sentences)
2. Practical recommendations and best practices on how to save even more money (5-7 bullet points)
   - Focus on actionable saving strategies and money-saving tips
   - Include specific, practical advice they can implement immediately
   - Consider their current savings rate and suggest ways to increase it
   - Provide Filipino context-specific saving tips (e.g., local markets, public transport, etc.)
   - Examples: meal prep, bulk buying, energy-saving tips, subscription audits, etc.
3. A list of 8-12 common monthly expenses they might have forgotten to include (as questions)
   - CRITICAL: Only suggest expenses NOT already in their current expenses list above
   - Do not suggest: {existing_expense_names_str}
   - Suggest different expense categories that are missing

Format your response as a JSON object with these exact keys:
{{
    "assessment": "Brief 2-3 sentence assessment",
    "recommendations": [
        "Practical saving tip 1 (specific and actionable)",
        "Practical saving tip 2 (specific and actionable)",
        ...
    ],
    "expense_questions": [
        "Have you included [expense category NOT in the list]?",
        "Did you remember [expense category NOT in the list]?",
        ...
    ]
}}

Be specific, actionable, and consider Philippine context (cost of living, local markets, public transport, etc.).
Focus on practical money-saving strategies that can help them save even more.
Remember: Only suggest expenses that are NOT already in their expense list."""
    
    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",  # Using Groq's fast model
            messages=[
                {
                    "role": "system",
                    "content": "You are a helpful financial advisor specializing in personal budgeting for Filipino professionals. Provide clear, actionable advice."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.7,
            max_tokens=1500,
        )
        
        # Extract response text
        response_text = response.choices[0].message.content.strip()
        
        # Try to parse JSON from response
        # Sometimes AI wraps JSON in markdown code blocks
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0].strip()
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0].strip()
        
        # Parse JSON response
        try:
            ai_response = json.loads(response_text)
        except json.JSONDecodeError:
            # If JSON parsing fails, create a structured response from text
            # This is a fallback
            lines = response_text.split('\n')
            assessment = ""
            recommendations = []
            expense_questions = []
            
            in_recommendations = False
            in_questions = False
            
            for line in lines:
                line = line.strip()
                if not line:
                    continue
                
                if "assessment" in line.lower() or ("assessment" not in line.lower() and not assessment and len(line) > 50):
                    if not assessment:
                        assessment = line
                elif "recommendation" in line.lower() or line.startswith("-") or line.startswith("*") or (line[0].isdigit() and "." in line[:3]):
                    in_recommendations = True
                    in_questions = False
                    clean_line = line.lstrip("-*0123456789. ")
                    if clean_line:
                        recommendations.append(clean_line)
                elif "question" in line.lower() or "forgot" in line.lower() or "?" in line:
                    in_questions = True
                    in_recommendations = False
                    clean_line = line.lstrip("-*0123456789. ")
                    if clean_line:
                        expense_questions.append(clean_line)
            
            ai_response = {
                "assessment": assessment or "Based on your budget, you have a good foundation for financial planning.",
                "recommendations": recommendations[:7] if recommendations else [
                    "Cook meals at home and meal prep to reduce dining out costs by 50-70%",
                    "Use public transportation or carpool instead of driving alone to save on gas",
                    "Review and cancel unused subscriptions (streaming, gym, apps) to free up monthly funds",
                    "Buy groceries in bulk during sales and use loyalty cards for discounts",
                    "Switch to energy-efficient appliances and turn off unused electronics to lower utility bills",
                    "Set up automatic savings transfers on payday before spending anything",
                    "Use the 24-hour rule for non-essential purchases to avoid impulse buying"
                ],
                "expense_questions": expense_questions[:10] if expense_questions else [
                    "Have you included utility bills (electricity, water, internet)?",
                    "Did you remember transportation costs?",
                    "Have you budgeted for groceries and food expenses?",
                    "Did you include phone/mobile data expenses?",
                    "Have you considered healthcare and medicine costs?",
                    "Did you remember insurance premiums?",
                    "Have you included entertainment and leisure expenses?",
                    "Did you budget for personal care and hygiene items?"
                ]
            }
        
        # Ensure all required fields exist
        if "assessment" not in ai_response:
            ai_response["assessment"] = "Based on your budget analysis, here are some insights to help you manage your finances better."
        
        if "recommendations" not in ai_response or not isinstance(ai_response["recommendations"], list):
            # Default practical saving recommendations
            if savings_rate < 0:
                ai_response["recommendations"] = [
                    "Immediately cut non-essential expenses to stop overspending",
                    "Create a strict meal plan and cook at home to reduce food costs by 60%",
                    "Cancel all non-essential subscriptions and memberships",
                    "Use public transportation or walk/bike instead of private vehicles",
                    "Negotiate bills (internet, phone) or switch to cheaper plans",
                    "Sell unused items to generate extra income",
                    "Find a side hustle or part-time work to increase income"
                ]
            elif savings_rate < 10:
                ai_response["recommendations"] = [
                    "Meal prep on weekends to reduce dining out and save 50-70% on food costs",
                    "Review and cancel unused subscriptions (Netflix, Spotify, gym) to free up ₱500-2000/month",
                    "Use public transportation or carpool to cut transportation costs by 30-50%",
                    "Buy groceries in bulk during sales and use loyalty programs for discounts",
                    "Switch to energy-efficient LED bulbs and unplug devices to reduce electricity by 10-20%",
                    "Set up automatic savings of 10% on payday before spending anything",
                    "Use the 24-hour rule: wait a day before buying non-essential items to avoid impulse purchases"
                ]
            elif savings_rate < 20:
                ai_response["recommendations"] = [
                    "Increase savings rate to 20% by cutting one major expense category (dining, entertainment, or shopping)",
                    "Meal prep and cook at home 5-6 days a week to save ₱2,000-4,000/month",
                    "Audit all subscriptions and cancel those you use less than 3x per month",
                    "Buy generic brands for household items to save 20-30% without quality loss",
                    "Use cashback apps and loyalty programs for groceries and purchases",
                    "Set up separate savings accounts for different goals (emergency, vacation, investment)",
                    "Invest your savings in high-yield savings accounts or low-risk investments to grow wealth"
                ]
            else:
                ai_response["recommendations"] = [
                    "Excellent savings rate! Consider investing 50% of savings in diversified investments for long-term growth",
                    "Maximize your savings by automating transfers to investment accounts on payday",
                    "Review insurance policies and shop around for better rates to save ₱500-1,500/month",
                    "Consider bulk buying for non-perishables during major sales to save 15-25%",
                    "Optimize tax deductions and contributions (SSS, Pag-IBIG) for maximum benefits",
                    "Build a 6-month emergency fund, then invest the rest in mutual funds or stocks",
                    "Share your saving strategies with family to create a household savings culture"
                ]
        
        # Default expense questions (comprehensive list)
        default_questions = [
            "Have you included utility bills (electricity, water)?",
            "Did you remember internet/WiFi subscription?",
            "Have you budgeted for mobile/data plan?",
            "Did you include transportation costs (gas, public transport, parking)?",
            "Have you considered healthcare and medicine expenses?",
            "Did you remember insurance premiums (life, health, car)?",
            "Have you included groceries and food expenses?",
            "Did you budget for dining out or takeout?",
            "Have you considered personal care items (shampoo, soap, etc.)?",
            "Did you remember household supplies and cleaning products?",
            "Have you included entertainment expenses (Netflix, Spotify, etc.)?",
            "Did you budget for gym membership or fitness activities?",
            "Have you considered clothing and personal items?",
            "Did you remember savings for gifts and special occasions?",
            "Have you included maintenance and repair costs?",
            "Did you budget for annual subscriptions or memberships?"
        ]
        
        if "expense_questions" not in ai_response or not isinstance(ai_response["expense_questions"], list):
            ai_response["expense_questions"] = default_questions
        else:
            # Filter out questions that match existing expenses
            ai_response["expense_questions"] = _filter_existing_expenses(
                ai_response["expense_questions"],
                existing_expense_names
            )
            
            # If filtering removed too many questions, add some defaults that don't match
            if len(ai_response["expense_questions"]) < 5:
                filtered_defaults = _filter_existing_expenses(default_questions, existing_expense_names)
                # Add filtered defaults to ensure we have enough questions
                for q in filtered_defaults:
                    if q not in ai_response["expense_questions"]:
                        ai_response["expense_questions"].append(q)
                    if len(ai_response["expense_questions"]) >= 10:
                        break
        
        return ai_response
        
    except Exception as e:
        # Fallback response if AI service fails
        print(f"Error calling Groq API: {str(e)}")
        return {
            "assessment": f"Based on your budget, you have ₱{savings:,.2f} remaining after expenses, representing {savings_rate:.1f}% of your net pay. This is a {'good' if savings_rate >= 20 else 'moderate' if savings_rate >= 10 else 'low'} savings rate.",
            "recommendations": [
                "Cook meals at home and meal prep on weekends to reduce dining out costs by 50-70%" if savings_rate < 20 else "Excellent savings! Invest 50% of savings in diversified portfolios for long-term wealth growth",
                "Review and cancel unused subscriptions (streaming, gym, apps) - can save ₱500-2,000/month",
                "Use public transportation or carpool instead of driving alone to save 30-50% on transportation",
                "Buy groceries in bulk during sales and use loyalty cards - save 15-25% on monthly food costs",
                "Switch to energy-efficient appliances and turn off unused electronics to reduce electricity bills by 10-20%",
                "Set up automatic savings transfers on payday before spending - 'pay yourself first' strategy",
                "Use the 24-hour rule for non-essential purchases to avoid impulse buying and save ₱1,000-3,000/month"
            ],
            "expense_questions": _filter_existing_expenses([
                "Have you included utility bills (electricity, water)?",
                "Did you remember internet/WiFi subscription?",
                "Have you budgeted for mobile/data plan?",
                "Did you include transportation costs (gas, public transport, parking)?",
                "Have you considered healthcare and medicine expenses?",
                "Did you remember insurance premiums (life, health, car)?",
                "Have you included groceries and food expenses?",
                "Did you budget for dining out or takeout?",
                "Have you considered personal care items (shampoo, soap, etc.)?",
                "Did you remember household supplies and cleaning products?",
                "Have you included entertainment expenses (Netflix, Spotify, etc.)?",
                "Did you budget for gym membership or fitness activities?",
                "Have you considered clothing and personal items?",
                "Did you remember savings for gifts and special occasions?",
                "Have you included maintenance and repair costs?",
                "Did you budget for annual subscriptions or memberships?"
            ], existing_expense_names) or [
                "Have you considered additional savings goals?",
                "Did you remember to budget for unexpected expenses?",
                "Have you included any subscription services?",
                "Did you budget for personal development or education?"
            ]
        }
