from fastapi import APIRouter, HTTPException
from schemas import SalaryComputationRequest, SalaryComputationResponse
import tax_computation

router = APIRouter(prefix="/compute", tags=["salary-computation"])

@router.post("/salary", response_model=SalaryComputationResponse)
def compute_salary(request: SalaryComputationRequest):
    """
    Compute salary breakdown with TRAIN Law tax and mandatory benefits (Philippines)
    
    This endpoint calculates:
    - SSS (Social Security System) contribution
    - PhilHealth contribution
    - Pag-IBIG (Home Development Mutual Fund) contribution
    - Income tax based on TRAIN Law
    - Net pay after all deductions
    
    Mandatory benefits are computed based on 2024 rates:
    - SSS: 4.5% of salary (capped at 1,350)
    - PhilHealth: 1.5% of salary (capped at 1,600)
    - Pag-IBIG: 1-2% of salary (capped at 100)
    
    Income tax follows TRAIN Law progressive tax brackets.
    """
    try:
        breakdown = tax_computation.compute_salary_breakdown(
            gross_salary=request.gross_salary,
            additional_deductions=request.additional_deductions
        )
        
        return SalaryComputationResponse(**breakdown)
    
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error computing salary: {str(e)}"
        )

@router.get("/tax-brackets")
def get_tax_brackets():
    """
    Get TRAIN Law tax brackets information
    """
    return {
        "description": "TRAIN Law Tax Brackets (2023 rates)",
        "brackets": [
            {
                "range": "₱0 - ₱250,000",
                "rate": "0%",
                "description": "Tax-free"
            },
            {
                "range": "₱250,001 - ₱400,000",
                "rate": "20%",
                "description": "20% of excess over ₱250,000"
            },
            {
                "range": "₱400,001 - ₱800,000",
                "rate": "25%",
                "description": "₱30,000 + 25% of excess over ₱400,000"
            },
            {
                "range": "₱800,001 - ₱2,000,000",
                "rate": "30%",
                "description": "₱130,000 + 30% of excess over ₱800,000"
            },
            {
                "range": "₱2,000,001 - ₱8,000,000",
                "rate": "32%",
                "description": "₱490,000 + 32% of excess over ₱2,000,000"
            },
            {
                "range": "Above ₱8,000,000",
                "rate": "35%",
                "description": "₱2,410,000 + 35% of excess over ₱8,000,000"
            }
        ],
        "mandatory_benefits": {
            "sss": {
                "rate": "4.5% of salary",
                "minimum": "₱180",
                "maximum": "₱1,350",
                "description": "Social Security System contribution"
            },
            "philhealth": {
                "rate": "1.5% of salary",
                "minimum": "₱200",
                "maximum": "₱1,600",
                "description": "Philippine Health Insurance Corporation contribution"
            },
            "pagibig": {
                "rate": "1-2% of salary",
                "minimum": "Varies",
                "maximum": "₱100",
                "description": "Home Development Mutual Fund contribution"
            }
        }
    }
