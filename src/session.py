
import secrets

_sessions:dict[str,int]={}

def create_session(user_id:str)->str:
  token=secrets.token_urlsafe(32)
  _sessions[token]=user_id
  return token

def get_session_user(token:str)->int|None:
  return _sessions.get(token)
