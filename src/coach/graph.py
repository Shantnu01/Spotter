from langgraph.graph import END,START,StateGraph

from .nodes import decide_whether_to_speak, find_form_issue, route_feedback
from .state import CoachState
from .prompts import feedback_prompt,end_prompt
from langchain_groq import  ChatGroq
from langchain_ollama import ChatOllama
from dotenv import load_dotenv
load_dotenv()
from .nodes import MILESTONE_EVENTS
fallback_model = ChatOllama(model="qwen2.5:7b")
model = ChatGroq(
    model="openai/gpt-oss-120b"
).with_fallbacks([fallback_model])
from langchain_core.output_parsers import StrOutputParser
from io import BytesIO
import logging
from gtts import gTTS

logger = logging.getLogger(__name__)

def generate_feedback(state: CoachState) -> dict[str, str]:
    if state.get("event_type") in MILESTONE_EVENTS:
        fallback = f"Milestone: {state['event_type']}"
        chain = end_prompt | model | StrOutputParser()
        try:
            res = chain.invoke({
                "event_type": state.get("event_type"),
                "exercise": state.get("exercise"),
            })
            return {"feedback_text": res}
        except Exception as exc:
            logger.warning("Groq milestone feedback failed, using fallback: %s", exc)
            return {"feedback_text": fallback}

    issue = state.get("issue") or f"Milestone: {state['event_type']}"
    chain = feedback_prompt | model | StrOutputParser()
    try:
        res = chain.invoke({
            "issue": issue,
            "exercise": state.get("exercise"),
        })
        return {"feedback_text": res}
    except Exception as exc:
        logger.warning("Groq feedback failed, using fallback: %s", exc)
        return {"feedback_text": issue}


def synthesize_audio(state: CoachState) -> dict[str, bytes]:
    try:
        buff = BytesIO()
        tts = gTTS(text=state["feedback_text"], lang="en")
        tts.write_to_fp(buff)
        return {"audio_bytes": buff.getvalue()}
    except Exception as exc:
        logger.warning("gTTS synthesis failed: %s", exc)
        return {"audio_bytes": b""}

builder = StateGraph(CoachState)

builder.add_node("find_form_issue", find_form_issue)
builder.add_node("decide_whether_to_speak", decide_whether_to_speak)
builder.add_node("generate_feedback", generate_feedback)
builder.add_node("synthesize_audio", synthesize_audio)

builder.add_edge(START,"find_form_issue")
builder.add_edge("find_form_issue","decide_whether_to_speak")
builder.add_conditional_edges("decide_whether_to_speak",route_feedback,{"speak":"generate_feedback","skip":END},)

builder.add_edge("generate_feedback", "synthesize_audio")
builder.add_edge("synthesize_audio", END)

coach_graph = builder.compile()
