from dotenv import load_dotenv
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
import os 
from contextlib import contextmanager

load_dotenv()

pool = ConnectionPool(
  conninfo = os.getenv("DATABASE_URL") or "",
  min_size = 1,
  max_size = 5,
  open = False,
  kwargs = {"row_factory":dict_row},
)

def init_pool():
  db_url = os.getenv("DATABASE_URL")
  if not db_url:
    raise RuntimeError("DATABASE_URL is not set")
  return pool.open(wait=True)

def close_pool():
  return pool.close()

@



