import os
import time
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client
from google import genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Resolver-AI API")

# Allow the local React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY"),
)
ai_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Credit cost per mode
MODE_COSTS = {
    "math": 1,
    "code": 2,
    "2d_3d": 5,
}

class SolveRequest(BaseModel):
    prompt: str
    mode: str = "math"  # "math", "code", or "2d_3d"

def get_user_and_credits(authorization: str):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing login token")
    token = authorization.split(" ")[1]
    auth_res = supabase.auth.get_user(token)
    if not auth_res.user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")

    user_id = auth_res.user.id
    profile = (
        supabase.table("profiles")
        .select("credits")
        .eq("id", user_id)
        .single()
        .execute()
    )
    return user_id, profile.data["credits"]

def generate_with_retry(system_prompt: str, user_prompt: str, retries: int = 3):
    for attempt in range(retries):
        try:
            response = ai_client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"{system_prompt}\n\nUser Problem:\n{user_prompt}",
            )
            return response.text
        except Exception as e:
            msg = str(e)
            if ("503" in msg or "UNAVAILABLE" in msg) and attempt < retries - 1:
                time.sleep(1.5 * (2 ** attempt))
                continue
            raise HTTPException(
                status_code=503,
                detail="The AI model is temporarily busy (503). No credits were deducted. Try again shortly.",
            )

@app.get("/")
def health_check():
    return {"app": "Resolver-AI", "status": "online"}

@app.post("/solve")
def solve_problem(req: SolveRequest, authorization: str = Header(None)):
    cost = MODE_COSTS.get(req.mode, 1)
    user_id, current_credits = get_user_and_credits(authorization)

    if current_credits < cost:
        raise HTTPException(status_code=402, detail="Not enough credits for this action.")

    instructions = {
        "math": (
            "You are Resolver-AI Math Verifier. Solve the problem step-by-step, "
            "double-check every calculation, and clearly highlight the verified final answer."
        ),
        "code": (
            "You are Resolver-AI Code Analyzer. Analyze the code or problem, identify any bugs "
            "or edge cases, and provide clean, verified, ready-to-run code."
        ),
        "2d_3d": (
            "You are Resolver-AI 2D/3D Visualizer. Write a clean, complete, runnable Python script "
            "(using matplotlib for 2D/3D plots or plotly) that accurately models and visualizes the request."
        ),
    }
    system_prompt = instructions.get(req.mode, instructions["math"])

    # 1. Generate and verify solution BEFORE charging credits
    solution_text = generate_with_retry(system_prompt, req.prompt)

    # 2. Deduct credits only after a successful response
    new_credits = current_credits - cost
    supabase.table("profiles").update({"credits": new_credits}).eq("id", user_id).execute()

    return {
        "solution": solution_text,
        "credits_spent": cost,
        "remaining_credits": new_credits,
    }