# Hot-reload triggered for Firebase initializing
import os
import requests
import firebase_admin
from pydantic import BaseModel
from fastapi import FastAPI
from fastapi import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from firebase_admin import credentials, auth
from dotenv import load_dotenv

app = FastAPI()

# Enable CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins (for dev)
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

class QueryRequest(BaseModel):
    query: str

@app.get("/")
def home():
    return {"message": "Backend working 🚀"}

load_dotenv()

# Initialize Firebase (requires serviceAccountKey.json from Firebase Console)
firebase_initialized = False
try:
    if os.path.exists("serviceAccountKey.json"):
        cred = credentials.Certificate("serviceAccountKey.json")
        firebase_admin.initialize_app(cred)
        firebase_initialized = True
    else:
        print("WARNING: serviceAccountKey.json not found. Firebase is NOT initialized.")
except Exception as e:
    print(f"WARNING: Firebase initialization failed - {e}")

class SignupRequest(BaseModel):
    username: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/signup")
def signup(req: SignupRequest):
    if not firebase_initialized:
        raise HTTPException(status_code=500, detail="Firebase Admin is not configured. Download serviceAccountKey.json from your Firebase Console and place it in the backend folder.")
        
    try:
        user = auth.create_user(
            email=req.email,
            password=req.password,
            display_name=req.username
        )
        return {"message": "Signup successful with Firebase!", "uid": user.uid}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/login")
def login(req: LoginRequest):
    api_key = os.getenv("FIREBASE_WEB_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="FIREBASE_WEB_API_KEY is missing in your .env file!")
        
    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={api_key}"
    payload = {
        "email": req.email,
        "password": req.password,
        "returnSecureToken": True
    }
    
    res = requests.post(url, json=payload)
    data = res.json()
    
    if res.status_code != 200:
        error_msg = data.get("error", {}).get("message", "Invalid credentials")
        raise HTTPException(status_code=401, detail=f"Firebase Login Failed: {error_msg}")
        
    return {
        "message": "Login successful via Firebase!", 
        "uid": data["localId"], 
        "token": data["idToken"], 
        "username": data.get("displayName", "User")
    }

# Query request endpoint
from pipeline import run_pipeline

@app.post("/api/query")
def process_query(req: QueryRequest):
    # Execute the actual Agent invocation
    try:
        result = run_pipeline(req.query)
        result_text = str(result)
        return {"response": result_text}
    except Exception as e:
        print(f"Error in backend pipeline: {e}")
        return {"response": f"## Research Report: {req.query}\n\n*Oops! The agents encountered an error.*\n\nError details: `{e}`"}