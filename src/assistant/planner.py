from datetime import date, timedelta
from typing import Literal, NotRequired, TypedDict
from uuid import uuid4

from dotenv import load_dotenv
from langchain_core.runnables import RunnableConfig
from langchain_groq import ChatGroq
from langchain_ollama import ChatOllama
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from database.enrollments import create_enrollment_with_schedule, get_active_enrollments
from database.fitness import get_profile, get_user_eligibility, list_catalog
from schemas.assistant import WorkoutPlanDraft
from src.eligibility import filter_eligible_exercises

load_dotenv()

_primary_llm = ChatGroq(model="openai/gpt-oss-120b").with_structured_output(WorkoutPlanDraft)
_fallback_llm = ChatOllama(model="qwen2.5:7b").with_structured_output(WorkoutPlanDraft)
planner_llm = _primary_llm.with_fallbacks([_fallback_llm])


class PlannerState(TypedDict):
    user_id: int
    request: str
    profile: NotRequired[dict | None]
    active_enrollments: NotRequired[list[dict]]
    eligibility: NotRequired[list[dict]]
    missing_info: NotRequired[list[str]]
    draft: NotRequired[dict | None]
    validation_errors: NotRequired[list[str]]
    warnings: NotRequired[list[str]]
    approved: NotRequired[bool | None]
    approval_key: NotRequired[str]
    saved_enrollment_id: NotRequired[int | None]


def load_context(state: PlannerState, config: RunnableConfig) -> dict:
    user_id = config["configurable"]["user_id"]
    return {
        "user_id": user_id,
        "profile": get_profile(user_id),
        "eligibility": get_user_eligibility(user_id),
        "active_enrollments": get_active_enrollments(user_id),
    }


def check_missing_info(state: PlannerState) -> dict:
    profile = state.get("profile")
    missing: list[str] = []

    if profile is None:
        missing.append("fitness_profile")
    else:
        if not profile.get("goals"):
            missing.append("goals")
        if not profile.get("days_per_week"):
            missing.append("days_per_week")

    if not state.get("request", "").strip():
        missing.append("request")

    if missing:
        answer = interrupt(
            {
                "type": "missing_info",
                "missing_fields": missing,
                "question": f"Before I draft your plan, please share: {', '.join(missing)}.",
            }
        )
        return {
            "request": f"{state.get('request', '')} {answer}".strip(),
            "missing_info": [],
        }

    return {"missing_info": []}


def generate_draft(state: PlannerState) -> dict:
    safe_names = [
        row["exercise_name"]
        for row in state.get("eligibility", [])
        if row["status"] == "safe"
    ]
    profile = state.get("profile") or {}
    today = date.today().isoformat()

    prompt = (
        f"Create a structured workout plan starting on {today}.\n"
        f"User request: {state['request']}\n"
        f"Goals: {profile.get('goals', [])}\n"
        f"Days per week: {profile.get('days_per_week', 3)}\n"
        f"Minutes per session: {profile.get('minutes_per_session', 30)}\n"
        f"Allowed SAFE exercises ONLY (use exact names): {safe_names}\n"
        f"Do NOT include any exercise outside this list."
    )

    draft = planner_llm.invoke(prompt)
    return {
        "draft": draft.model_dump(mode="json"),
        "approval_key": state.get("approval_key") or uuid4().hex,
    }


def validate_draft(state: PlannerState) -> dict:
    draft = state.get("draft")
    profile = state.get("profile") or {}
    errors: list[str] = []
    warnings: list[str] = []

    if not draft:
        return {"validation_errors": ["No draft was generated."], "warnings": []}

    eligible_names = {
        ex["name"] for ex in filter_eligible_exercises(profile, list_catalog())
    }
    start = date.fromisoformat(draft["start_date"])
    existing_dates = {
        str(e.get("start_date")) for e in state.get("active_enrollments", [])
    }

    for day in draft.get("days", []):
        scheduled = start + timedelta(days=day["day_offset"])
        if scheduled.isoformat() in existing_dates:
            warnings.append(
                f"Schedule overlap with an active plan on {scheduled.isoformat()}."
            )
        for ex in day.get("exercises", []):
            name = ex["exercise_name"]
            if name not in eligible_names:
                errors.append(
                    f"Blocked exercise (restricted or missing equipment): {name}"
                )

    return {"validation_errors": errors, "warnings": warnings}


def approval_gate(state: PlannerState) -> dict:
    decision = interrupt(
        {
            "type": "plan_approval",
            "draft": state.get("draft"),
            "warnings": state.get("warnings", []),
        }
    )
    return {"approved": bool(decision)}


def save_enrollment(state: PlannerState, config: RunnableConfig) -> dict:
    if not state.get("approved"):
        return {"saved_enrollment_id": None}

    user_id = config["configurable"]["user_id"]
    profile = get_profile(user_id)
    if profile is None:
        return {
            "validation_errors": ["Fitness profile missing."],
            "saved_enrollment_id": None,
        }

    draft = state["draft"]
    eligible_names = {
        ex["name"] for ex in filter_eligible_exercises(profile, list_catalog())
    }

    start = date.fromisoformat(draft["start_date"])
    sessions: list[dict] = []
    for day_idx, day in enumerate(draft.get("days", []), start=1):
        scheduled_date = start + timedelta(days=day["day_offset"])
        for ex in day.get("exercises", []):
            if ex["exercise_name"] not in eligible_names:
                return {
                    "validation_errors": [
                        f"Blocked on re-validation: {ex['exercise_name']}"
                    ],
                    "saved_enrollment_id": None,
                }
            sessions.append(
                {
                    "scheduled_date": scheduled_date,
                    "day_number": day_idx,
                    "exercise_name": ex["exercise_name"],
                    "target_sets": ex["sets"],
                    "target_reps": ex["reps"],
                }
            )

    enrollment_id = create_enrollment_with_schedule(
        user_id=user_id,
        plan_name=draft["plan_name"],
        start_date=start,
        sessions=sessions,
        approval_key=state["approval_key"],
    )
    return {"saved_enrollment_id": enrollment_id}


def route_after_validation(state: PlannerState) -> Literal["approve", "stop"]:
    return "stop" if state.get("validation_errors") else "approve"


def route_after_approval(state: PlannerState) -> Literal["save", "stop"]:
    return "save" if state.get("approved") else "stop"


def build_planner_graph(checkpointer=None):
    builder = StateGraph(PlannerState)

    builder.add_node("load_context", load_context)
    builder.add_node("check_missing_info", check_missing_info)
    builder.add_node("generate_draft", generate_draft)
    builder.add_node("validate_draft", validate_draft)
    builder.add_node("approval_gate", approval_gate)
    builder.add_node("save_enrollment", save_enrollment)

    builder.add_edge(START, "load_context")
    builder.add_edge("load_context", "check_missing_info")
    builder.add_edge("check_missing_info", "generate_draft")
    builder.add_edge("generate_draft", "validate_draft")
    builder.add_conditional_edges(
        "validate_draft",
        route_after_validation,
        {"approve": "approval_gate", "stop": END},
    )
    builder.add_conditional_edges(
        "approval_gate",
        route_after_approval,
        {"save": "save_enrollment", "stop": END},
    )
    builder.add_edge("save_enrollment", END)

    return builder.compile(checkpointer=checkpointer)
