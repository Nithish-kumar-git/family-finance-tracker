"""Public, read-only demonstration. Never imports a database or household model."""
from datetime import date

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from schemas import DemoChatRequest, ChatResponse
from services import ai_service
from routers.ai import _failure

router = APIRouter()

# Matches the initial synthetic browser fixture (syntheticData in
# familyfinancetracker/src/utils/workspace.js), not real household records.
# Edits to browser records are deliberately not uploaded through this endpoint.
_SPENT = {
    "groceries": (4250, "Synthetic grocery shop 2400, Weekend market 1850"),
    "transport": (900, "Synthetic travel"),
    "household": (14000, "Monthly rent"),
    "utilities": (2100, "Electricity bill"),
    "medical": (650, "Pharmacy essentials"),
    "personal": (480, "Lunch with friends"),
    "education": (1200, "Online course"),
}
_BUDGETS = {"groceries": 8000, "utilities": 3500, "transport": 4000, "medical": 2000,
            "personal": 3000, "household": 16000, "education": 2000, "lic_premium": 1200,
            "chit_contribution": 2000, "other": 2500}


def rupees(value):
    """Format with Indian digit grouping: 267500 becomes ₹2,67,500."""
    digits = str(value)
    head, tail = digits[:-3], digits[-3:]
    groups = []
    while head:
        groups.insert(0, head[-2:])
        head = head[:-2]
    return "₹" + ",".join([*groups, tail])


def with_rupees(value, key=""):
    """Write every amount out for the model, which can misplace the commas."""
    if isinstance(value, dict):
        return {name: with_rupees(item, name) for name, item in value.items()}
    if isinstance(value, list):
        return [with_rupees(item) for item in value]
    if type(value) is int and key not in {"percent_of_budget_used", "grams"}:
        return rupees(value)
    return value


def demo_context(today=None):
    """Build the fixed example; only the dates move, as they do in the browser."""
    today = today or date.today()
    next_year = today.year + 1
    return {
        "workspace": "fictional demonstration; never a real household",
        "month": today.strftime("%B %Y"),
        "monthly_income": 70000,
        "total_expenses_this_month": 23580,
        "monthly_surplus": 46420,
        # Differences are worked out here so the model never has to do the sums.
        "categories": {
            name: {"spent": _SPENT.get(name, (0, ""))[0], "monthly_budget": budget,
                   "left_in_budget": budget - _SPENT.get(name, (0, ""))[0],
                   "percent_of_budget_used": round(100 * _SPENT.get(name, (0, ""))[0] / budget),
                   "entries": _SPENT.get(name, (0, "none this month"))[1]}
            for name, budget in _BUDGETS.items()},
        "net_worth": {
            "total": 267500, "fixed_deposits": 150000, "mutual_funds": 42500,
            "gold": 35000, "bank_savings_and_liquid_fund": 40000},
        "fixed_deposit": {"bank": "Example Bank", "principal": 150000, "interest_rate_percent": 6.5,
                          "matures": f"{next_year}-12-01"},
        "mutual_fund": {"name": "Example Index Fund", "invested": 40000, "current_value": 42500, "gain": 2500},
        "gold": {"grams": 5, "value_per_gram": 7000},
        "insurance": {"plan": "Example protection plan", "annual_premium": 12000,
                      "next_due": f"{next_year}-03-01"},
        "savings_group": {"monthly_contribution": 2000, "expected_payout": 24000,
                          "completes": f"{next_year}-06-01"},
        "emergency_fund": {"balance": 40000, "liquid_fund": 25000, "cash_in_bank": 15000,
                           "target": 100000, "still_needed": 60000},
        "goals": [{"title": "Build a savings buffer", "amount": 100000, "due": f"{next_year}-01-01"}],
        "job_applications": [{"company": "Example Company", "role": "Graduate Engineer", "status": "applied"}],
        "note": "Use only this original synthetic example. Browser edits are not included. "
                "No access to private records, tools, accounts, or write operations.",
    }

@router.post("/demo/ai/chat", response_model=ChatResponse)
def demo_chat(body: DemoChatRequest):
    try:
        answer = ai_service.chat(body.question, with_rupees(demo_context()), body.history)
        return JSONResponse({"answer": answer}, headers={"Cache-Control": "no-store"})
    except Exception as error:
        return _failure(error)
