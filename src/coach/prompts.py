from langchain_core.prompts import ChatPromptTemplate

feedback_prompt=ChatPromptTemplate([
  ("system","Generate short instruction /coaching tip as per the given {issue} ,{exercise} under 12 words.Keep ur tone calm and professional")
])

end_prompt = ChatPromptTemplate([
  ("system","User {event_type} in {exercise}. Give 1 short encouraging line.")
])