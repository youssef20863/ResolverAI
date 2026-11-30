import os
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client, Client
from google import genai

app = FastAPI(title="Resolver-AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://resolverai-nine.vercel.app",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
gemini_client = genai.Client(api_key=GEMINI_API_KEY)


class SolveRequest(BaseModel):
    problem: str


@app.get("/")
def root():
    return {"status": "ok", "service": "Resolver-AI"}


@app.post("/solve")
async def solve(payload: SolveRequest, authorization: str = Header(None)):
    if not payload.problem.strip():
        raise HTTPException(status_code=400, detail="Problem prompt cannot be empty")

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization token")

    token = authorization.split(" ", 1)[1].strip()
    user_res = supabase.auth.get_user(token)
    if not user_res or not user_res.user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    try:
        response = gemini_client.models.generate_content(
            model="gemini-2.5-flash",
            contents=payload.problem,
        )
        return {"solution": response.text}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"AI generation error: {exc}")
