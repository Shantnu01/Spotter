# Modular safety building blocks: map conditions/symptoms -> reusable stress tags
CONDITION_BLOCKS: dict[str, set[str]] = {
    # Joint & mechanical blocks
    "knee_pain": {"knee_load"},
    "arthritis_knee": {"knee_load"},
    "lower_back_injury": {"spine_load"},
    "herniated_disc": {"spine_load"},
    "sciatica": {"spine_load"},
    "wrist_pain": {"wrist_load"},
    "carpal_tunnel": {"wrist_load"},
    "shoulder_injury": {"shoulder_overhead"},
    "rotator_cuff": {"shoulder_overhead"},
    "elbow_pain": {"elbow_load"},
    "tennis_elbow": {"elbow_load"},
    "neck_pain": {"neck_load"},
    "ankle_injury": {"ankle_load"},
    # Breathing & cardio building blocks (1 + 1 modular composition)
    "hard_to_breathe": {"breathing_difficulty"},
    "gasp_for_air": {"breathing_difficulty", "cardio_strain"},
    "cold": {"breathing_difficulty"},
    "asthma": {"breathing_difficulty", "cardio_strain"},
    "copd": {"breathing_difficulty", "cardio_strain"},
    # Heart & metabolic blocks
    "high_blood_pressure": {"blood_pressure_spike", "cardio_strain"},
    "low_blood_pressure": {"orthostatic_dizziness"},
    "diabetes": {"cardio_strain"},
    "heart_attack_history": {"cardio_strain", "blood_pressure_spike", "needs_doctor_clearance"},
    "chest_pain": {"needs_doctor_clearance"},
}


HARD_STOP_BLOCKS: set[str] = {"needs_doctor_clearance"}



def expand_restrictions(tags: list[str] | set[str]) -> set[str]:
    """Expand raw condition/restriction tags into modular safety block tags."""
    expanded: set[str] = set()
    for tag in tags:
        key = tag.strip().lower()
        if not key:
            continue
        expanded.add(key)
        expanded |= CONDITION_BLOCKS.get(key, set())
    return expanded


def get_exercise_warnings(profile: dict, exercise: dict) -> list[str]:
    user_blocks = expand_restrictions(profile.get("restrictions", []))
    hard_stops = sorted(user_blocks & HARD_STOP_BLOCKS)
    if hard_stops:
        return [f"Medical clearance required: {tag}" for tag in hard_stops]

    ex_blocks = expand_restrictions(exercise.get("contraindications", []))
    conflicts = sorted(user_blocks & ex_blocks)
    return [f"Conflicts with safety block: {tag}" for tag in conflicts]


def filter_eligible_exercises(profile: dict, catalog: list[dict]) -> list[dict]:
    user_blocks = expand_restrictions(profile.get("restrictions", []))
    if user_blocks & HARD_STOP_BLOCKS:
        return []

    user_equipment = set(profile.get("equipment", []))
    eligible = []
    for ex in catalog:
        ex_blocks = expand_restrictions(ex.get("contraindications", []))
        if user_blocks & ex_blocks:
            continue
        if not set(ex.get("equipment_required", [])).issubset(user_equipment):
            continue
        eligible.append(ex)
    return eligible


def evaluate_catalog_eligibility(
    profile: dict, catalog: list[dict]
) -> list[tuple[str, str, str]]:
    """Build (exercise_name, status, reason) rows for user_exercise_eligibility."""
    user_equipment = set(profile.get("equipment", []))
    rows: list[tuple[str, str, str]] = []
    for ex in catalog:
        warnings = get_exercise_warnings(profile, ex)
        if warnings:
            rows.append((ex["name"], "restricted", "; ".join(warnings)))
            continue
        missing_eq = sorted(set(ex.get("equipment_required", [])) - user_equipment)
        if missing_eq:
            rows.append((ex["name"], "warning", f"Missing equipment: {', '.join(missing_eq)}"))
            continue
        rows.append((ex["name"], "safe", "Eligible based on your profile"))
    return rows
