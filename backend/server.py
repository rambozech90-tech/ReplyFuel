from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, UploadFile, File, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import aiofiles
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Environment variables
JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback_secret')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# Create upload directory
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ========================
# PYDANTIC MODELS
# ========================

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    username: str
    email: str
    subscription_tier: str = "free"
    daily_generation_count: int = 0
    boost_credits: int = 0
    profile_theme: Optional[str] = None
    cosmetic_badge: Optional[str] = None
    custom_title_color: Optional[str] = None
    crown_design: Optional[str] = None
    total_votes: int = 0
    weekly_votes: int = 0
    rank: Optional[int] = None
    picture: Optional[str] = None

class PostCreate(BaseModel):
    content: str
    tone: str = "standard"
    is_public: bool = True
    post_type: str = "dating_advice"  # dating_advice or looksmax

class PostResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    post_id: str
    user_id: str
    username: str
    content: str
    ai_response: str
    tone: str
    is_public: bool
    post_type: str
    upvotes: int = 0
    downvotes: int = 0
    score: int = 0
    boost_multiplier: float = 1.0
    boost_end_time: Optional[str] = None
    is_boosted: bool = False
    created_at: str
    image_url: Optional[str] = None
    user_cosmetics: Optional[Dict] = None

class VoteCreate(BaseModel):
    post_id: str
    vote_type: str  # upvote or downvote

class BoostPurchase(BaseModel):
    post_id: str
    boost_tier: int  # 1, 3, or 5

class PowerUpPurchase(BaseModel):
    power_up_type: str  # visibility_surge, spotlight, shield
    post_id: Optional[str] = None

class AIGenerateRequest(BaseModel):
    prompt: str
    tone: str = "standard"
    post_type: str = "dating_advice"
    image_base64: Optional[str] = None
    is_public: bool = True

class CosmeticPurchase(BaseModel):
    cosmetic_type: str  # theme, badge, title_color, crown
    cosmetic_id: str

class LeaderboardEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    username: str
    total_votes: int
    weekly_votes: int
    rank: int
    profile_theme: Optional[str] = None
    cosmetic_badge: Optional[str] = None
    crown_design: Optional[str] = None
    picture: Optional[str] = None

class CheckoutRequest(BaseModel):
    package_type: str  # boost_credits, elite_subscription, cosmetic, power_up
    package_id: str
    origin_url: str

# ========================
# AUTH HELPERS
# ========================

def create_jwt_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def verify_jwt_token(token: str) -> Dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(request: Request) -> Dict:
    # Check cookie first
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session:
            expires_at = session.get("expires_at")
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                if user:
                    return user
    
    # Check Authorization header
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        payload = verify_jwt_token(token)
        user = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0})
        if user:
            return user
    
    raise HTTPException(status_code=401, detail="Not authenticated")

async def get_optional_user(request: Request) -> Optional[Dict]:
    try:
        return await get_current_user(request)
    except HTTPException:
        return None

# ========================
# AUTH ENDPOINTS
# ========================

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"$or": [{"email": user_data.email}, {"username": user_data.username}]})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    hashed_password = bcrypt.hashpw(user_data.password.encode(), bcrypt.gensalt()).decode()
    
    user_doc = {
        "user_id": user_id,
        "username": user_data.username,
        "email": user_data.email,
        "password": hashed_password,
        "subscription_tier": "free",
        "daily_generation_count": 0,
        "last_generation_reset": datetime.now(timezone.utc).isoformat(),
        "boost_credits": 0,
        "profile_theme": None,
        "cosmetic_badge": None,
        "custom_title_color": None,
        "crown_design": None,
        "total_votes": 0,
        "weekly_votes": 0,
        "looksmax_uses": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_jwt_token(user_id, user_data.email)
    
    return {"token": token, "user": {k: v for k, v in user_doc.items() if k != "password" and k != "_id"}}

@api_router.post("/auth/login")
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(user_data.password.encode(), user["password"].encode()):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_jwt_token(user["user_id"], user["email"])
    return {"token": token, "user": {k: v for k, v in user.items() if k != "password"}}

# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
@api_router.post("/auth/google/session")
async def google_auth_session(request: Request):
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    async with httpx.AsyncClient() as client_http:
        response = await client_http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        google_data = response.json()
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": google_data["email"]}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update picture if changed
        if google_data.get("picture") != existing_user.get("picture"):
            await db.users.update_one({"user_id": user_id}, {"$set": {"picture": google_data.get("picture")}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "username": google_data["name"].replace(" ", "_").lower()[:20],
            "email": google_data["email"],
            "password": None,
            "picture": google_data.get("picture"),
            "subscription_tier": "free",
            "daily_generation_count": 0,
            "last_generation_reset": datetime.now(timezone.utc).isoformat(),
            "boost_credits": 0,
            "profile_theme": None,
            "cosmetic_badge": None,
            "custom_title_color": None,
            "crown_design": None,
            "total_votes": 0,
            "weekly_votes": 0,
            "looksmax_uses": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    
    # Store session
    session_token = google_data["session_token"]
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password": 0})
    
    response = JSONResponse(content={"user": user})
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7*24*60*60
    )
    return response

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return {k: v for k, v in user.items() if k != "password"}

@api_router.post("/auth/logout")
async def logout(request: Request):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response = JSONResponse(content={"message": "Logged out"})
    response.delete_cookie("session_token", path="/")
    return response

# ========================
# AI GENERATION
# ========================

async def check_generation_limit(user: Dict) -> bool:
    if user["subscription_tier"] == "elite":
        return True
    
    # Reset daily count if 24 hours passed
    last_reset = datetime.fromisoformat(user["last_generation_reset"])
    if last_reset.tzinfo is None:
        last_reset = last_reset.replace(tzinfo=timezone.utc)
    
    if datetime.now(timezone.utc) - last_reset > timedelta(hours=24):
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": {"daily_generation_count": 0, "last_generation_reset": datetime.now(timezone.utc).isoformat()}}
        )
        return True
    
    return user["daily_generation_count"] < 5

async def check_active_posts(user: Dict) -> bool:
    if user["subscription_tier"] == "elite":
        return True
    
    active_count = await db.posts.count_documents({"user_id": user["user_id"], "is_public": True})
    max_posts = 5 if user["subscription_tier"] == "premium" else 1
    return active_count < max_posts

TONE_PROMPTS = {
    "standard": "Give helpful, friendly dating advice.",
    "dark_psychology": "Use psychological influence techniques and dark psychology tactics in your dating advice. Be strategic and Machiavellian.",
    "elite_smooth": "Channel ultimate charisma and smooth operator energy. Be suave, confident, and effortlessly charming.",
    "high_status": "Frame everything from a high-status, abundance mindset. You're the prize, not the chaser.",
    "mystery_mode": "Create intrigue and mystery. Be enigmatic and leave them wanting more."
}

@api_router.post("/ai/generate")
async def generate_ai_response(request: Request, data: AIGenerateRequest):
    user = await get_current_user(request)
    
    # Check limits
    if not await check_generation_limit(user):
        raise HTTPException(status_code=403, detail="Daily generation limit reached. Upgrade to Elite for unlimited!")
    
    if data.is_public and not await check_active_posts(user):
        raise HTTPException(status_code=403, detail="Active post limit reached. Delete a post or upgrade!")
    
    # Check tone access
    premium_tones = ["dark_psychology", "elite_smooth", "high_status", "mystery_mode"]
    if data.tone in premium_tones and user["subscription_tier"] not in ["premium", "elite"]:
        raise HTTPException(status_code=403, detail=f"'{data.tone}' tone requires Premium subscription!")
    
    # Check LooksMax access
    if data.post_type == "looksmax" and data.image_base64:
        if user["subscription_tier"] == "free" and user.get("looksmax_uses", 0) >= 1:
            raise HTTPException(status_code=403, detail="Free LooksMax limit reached! Upgrade for unlimited access.")
    
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
        
        tone_prompt = TONE_PROMPTS.get(data.tone, TONE_PROMPTS["standard"])
        
        if data.post_type == "looksmax" and data.image_base64:
            system_message = f"""You are an expert image analyst and style consultant for the LooksMax feature.
{tone_prompt}
Analyze the person's appearance and provide:
1. Overall assessment and first impression
2. Specific areas for improvement (grooming, skincare, etc.)
3. Style recommendations (modern, trendy outfits)
4. Attractiveness tier score (1-10 with explanation)
5. Facial feature analysis
Be honest but encouraging. Focus on actionable improvements."""
            
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"looksmax_{uuid.uuid4().hex[:8]}",
                system_message=system_message
            ).with_model("openai", "gpt-5.2")
            
            image_content = ImageContent(image_base64=data.image_base64)
            user_message = UserMessage(text=data.prompt or "Analyze my appearance and give me style advice.", file_contents=[image_content])
        else:
            system_message = f"""You are the ultimate dating coach for the Dating Arena competition.
{tone_prompt}
Give concise, actionable dating advice. Be witty and engaging.
Users are competing for the best advice on the leaderboard, so make it memorable!"""
            
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"dating_{uuid.uuid4().hex[:8]}",
                system_message=system_message
            ).with_model("openai", "gpt-5.2")
            
            user_message = UserMessage(text=data.prompt)
        
        ai_response = await chat.send_message(user_message)
        
        # Update generation count
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$inc": {"daily_generation_count": 1, "looksmax_uses": 1 if data.post_type == "looksmax" else 0}}
        )
        
        # Create post
        post_id = f"post_{uuid.uuid4().hex[:12]}"
        image_url = None
        
        if data.image_base64:
            # Save image
            image_filename = f"{post_id}.jpg"
            image_path = UPLOAD_DIR / image_filename
            image_data = base64.b64decode(data.image_base64)
            async with aiofiles.open(image_path, 'wb') as f:
                await f.write(image_data)
            image_url = f"/api/images/{image_filename}"
        
        post_doc = {
            "post_id": post_id,
            "user_id": user["user_id"],
            "username": user["username"],
            "content": data.prompt,
            "ai_response": ai_response,
            "tone": data.tone,
            "is_public": data.is_public,
            "post_type": data.post_type,
            "upvotes": 0,
            "downvotes": 0,
            "score": 0,
            "boost_multiplier": 1.0,
            "boost_end_time": None,
            "shield_end_time": None,
            "spotlight_end_time": None,
            "image_url": image_url,
            "image_expires_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat() if image_url else None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.posts.insert_one(post_doc)
        
        return {
            "post_id": post_id,
            "ai_response": ai_response,
            "remaining_generations": 5 - user["daily_generation_count"] - 1 if user["subscription_tier"] == "free" else "unlimited"
        }
        
    except Exception as e:
        logger.error(f"AI generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

# ========================
# POSTS & FEED
# ========================

@api_router.get("/posts/feed")
async def get_feed(request: Request, feed_type: str = "trending", page: int = 1, limit: int = 20):
    user = await get_optional_user(request)
    skip = (page - 1) * limit
    
    now = datetime.now(timezone.utc)
    
    # Update expired boosts
    await db.posts.update_many(
        {"boost_end_time": {"$lt": now.isoformat()}, "boost_multiplier": {"$gt": 1}},
        {"$set": {"boost_multiplier": 1.0, "boost_end_time": None}}
    )
    
    if feed_type == "trending":
        # Trending = score * boost_multiplier, sorted by effective score
        pipeline = [
            {"$match": {"is_public": True}},
            {"$addFields": {"effective_score": {"$multiply": ["$score", "$boost_multiplier"]}}},
            {"$sort": {"effective_score": -1, "created_at": -1}},
            {"$skip": skip},
            {"$limit": limit},
            {"$project": {"_id": 0}}
        ]
    elif feed_type == "latest":
        pipeline = [
            {"$match": {"is_public": True}},
            {"$sort": {"created_at": -1}},
            {"$skip": skip},
            {"$limit": limit},
            {"$project": {"_id": 0}}
        ]
    else:  # top
        pipeline = [
            {"$match": {"is_public": True}},
            {"$sort": {"score": -1}},
            {"$skip": skip},
            {"$limit": limit},
            {"$project": {"_id": 0}}
        ]
    
    posts = await db.posts.aggregate(pipeline).to_list(limit)
    
    # Add user cosmetics and check if boosted
    for post in posts:
        post_user = await db.users.find_one({"user_id": post["user_id"]}, {"_id": 0})
        if post_user:
            post["user_cosmetics"] = {
                "profile_theme": post_user.get("profile_theme"),
                "cosmetic_badge": post_user.get("cosmetic_badge"),
                "crown_design": post_user.get("crown_design"),
                "picture": post_user.get("picture")
            }
        
        # Check if currently boosted
        boost_end = post.get("boost_end_time")
        if boost_end:
            boost_end_dt = datetime.fromisoformat(boost_end) if isinstance(boost_end, str) else boost_end
            if boost_end_dt.tzinfo is None:
                boost_end_dt = boost_end_dt.replace(tzinfo=timezone.utc)
            post["is_boosted"] = boost_end_dt > now
        else:
            post["is_boosted"] = False
        
        # Check if user voted
        if user:
            vote = await db.votes.find_one({"user_id": user["user_id"], "post_id": post["post_id"]}, {"_id": 0})
            post["user_vote"] = vote["vote_type"] if vote else None
        else:
            post["user_vote"] = None
    
    return {"posts": posts, "page": page, "has_more": len(posts) == limit}

@api_router.get("/posts/my")
async def get_my_posts(request: Request):
    user = await get_current_user(request)
    posts = await db.posts.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"posts": posts}

@api_router.get("/posts/{post_id}")
async def get_post(post_id: str, request: Request):
    user = await get_optional_user(request)
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    if not post["is_public"] and (not user or user["user_id"] != post["user_id"]):
        raise HTTPException(status_code=403, detail="Private post")
    
    return post

@api_router.delete("/posts/{post_id}")
async def delete_post(post_id: str, request: Request):
    user = await get_current_user(request)
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    if post["user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your post")
    
    await db.posts.delete_one({"post_id": post_id})
    await db.votes.delete_many({"post_id": post_id})
    
    return {"message": "Post deleted"}

# ========================
# VOTING
# ========================

@api_router.post("/vote")
async def vote(request: Request, vote_data: VoteCreate):
    user = await get_current_user(request)
    post = await db.posts.find_one({"post_id": vote_data.post_id}, {"_id": 0})
    
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    if post["user_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot vote on your own post")
    
    existing_vote = await db.votes.find_one({"user_id": user["user_id"], "post_id": vote_data.post_id}, {"_id": 0})
    
    now = datetime.now(timezone.utc)
    shield_active = False
    if post.get("shield_end_time"):
        shield_end = datetime.fromisoformat(post["shield_end_time"]) if isinstance(post["shield_end_time"], str) else post["shield_end_time"]
        if shield_end.tzinfo is None:
            shield_end = shield_end.replace(tzinfo=timezone.utc)
        shield_active = shield_end > now
    
    if existing_vote:
        if existing_vote["vote_type"] == vote_data.vote_type:
            # Remove vote
            await db.votes.delete_one({"user_id": user["user_id"], "post_id": vote_data.post_id})
            
            if vote_data.vote_type == "upvote":
                await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"upvotes": -1, "score": -1}})
                await db.users.update_one({"user_id": post["user_id"]}, {"$inc": {"total_votes": -1, "weekly_votes": -1}})
            else:
                if not shield_active:
                    await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"downvotes": -1, "score": 1}})
            
            return {"message": "Vote removed", "new_score": post["score"] - 1 if vote_data.vote_type == "upvote" else post["score"] + 1}
        else:
            # Change vote
            await db.votes.update_one(
                {"user_id": user["user_id"], "post_id": vote_data.post_id},
                {"$set": {"vote_type": vote_data.vote_type}}
            )
            
            if vote_data.vote_type == "upvote":
                score_change = 2 if not shield_active else 1
                await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"upvotes": 1, "downvotes": -1, "score": score_change}})
                await db.users.update_one({"user_id": post["user_id"]}, {"$inc": {"total_votes": 2, "weekly_votes": 2}})
            else:
                if shield_active:
                    await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"upvotes": -1, "downvotes": 1, "score": -1}})
                else:
                    await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"upvotes": -1, "downvotes": 1, "score": -2}})
                await db.users.update_one({"user_id": post["user_id"]}, {"$inc": {"total_votes": -2, "weekly_votes": -2}})
            
            updated_post = await db.posts.find_one({"post_id": vote_data.post_id}, {"_id": 0})
            return {"message": "Vote changed", "new_score": updated_post["score"]}
    else:
        # New vote
        await db.votes.insert_one({
            "vote_id": f"vote_{uuid.uuid4().hex[:12]}",
            "user_id": user["user_id"],
            "post_id": vote_data.post_id,
            "vote_type": vote_data.vote_type,
            "created_at": now.isoformat()
        })
        
        if vote_data.vote_type == "upvote":
            await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"upvotes": 1, "score": 1}})
            await db.users.update_one({"user_id": post["user_id"]}, {"$inc": {"total_votes": 1, "weekly_votes": 1}})
        else:
            if shield_active:
                # Shield active - record downvote but don't decrease score
                await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"downvotes": 1}})
            else:
                await db.posts.update_one({"post_id": vote_data.post_id}, {"$inc": {"downvotes": 1, "score": -1}})
        
        updated_post = await db.posts.find_one({"post_id": vote_data.post_id}, {"_id": 0})
        return {"message": "Voted", "new_score": updated_post["score"]}

# ========================
# LEADERBOARD
# ========================

@api_router.get("/leaderboard")
async def get_leaderboard(timeframe: str = "weekly", limit: int = 50):
    sort_field = "weekly_votes" if timeframe == "weekly" else "total_votes"
    
    users = await db.users.find({}, {"_id": 0, "password": 0}).sort(sort_field, -1).limit(limit).to_list(limit)
    
    leaderboard = []
    for i, user in enumerate(users):
        leaderboard.append({
            "rank": i + 1,
            "user_id": user["user_id"],
            "username": user["username"],
            "total_votes": user.get("total_votes", 0),
            "weekly_votes": user.get("weekly_votes", 0),
            "profile_theme": user.get("profile_theme"),
            "cosmetic_badge": user.get("cosmetic_badge"),
            "crown_design": user.get("crown_design"),
            "picture": user.get("picture"),
            "subscription_tier": user.get("subscription_tier", "free")
        })
    
    return {"leaderboard": leaderboard, "timeframe": timeframe}

@api_router.get("/leaderboard/my-rank")
async def get_my_rank(request: Request):
    user = await get_current_user(request)
    
    # Get weekly rank
    higher_weekly = await db.users.count_documents({"weekly_votes": {"$gt": user.get("weekly_votes", 0)}})
    weekly_rank = higher_weekly + 1
    
    # Get all-time rank
    higher_total = await db.users.count_documents({"total_votes": {"$gt": user.get("total_votes", 0)}})
    total_rank = higher_total + 1
    
    # Check danger zone (bottom 10 of top 50)
    in_danger_zone = 40 <= weekly_rank <= 50
    
    return {
        "weekly_rank": weekly_rank,
        "total_rank": total_rank,
        "weekly_votes": user.get("weekly_votes", 0),
        "total_votes": user.get("total_votes", 0),
        "in_danger_zone": in_danger_zone
    }

# ========================
# BOOSTS & POWER-UPS
# ========================

BOOST_TIERS = {
    1: {"duration_hours": 2, "multiplier": 1.5, "credits": 10},
    3: {"duration_hours": 6, "multiplier": 2.0, "credits": 25},
    5: {"duration_hours": 12, "multiplier": 3.0, "credits": 50}
}

POWER_UPS = {
    "visibility_surge": {"duration_hours": 2, "credits": 15, "description": "2x exposure weight"},
    "spotlight": {"duration_hours": 1, "credits": 30, "description": "Pin to top of feed"},
    "shield": {"duration_hours": 1, "credits": 20, "description": "Protect from downvotes"}
}

@api_router.post("/boost/apply")
async def apply_boost(request: Request, boost_data: BoostPurchase):
    user = await get_current_user(request)
    
    if boost_data.boost_tier not in BOOST_TIERS:
        raise HTTPException(status_code=400, detail="Invalid boost tier")
    
    tier = BOOST_TIERS[boost_data.boost_tier]
    
    if user["boost_credits"] < tier["credits"]:
        raise HTTPException(status_code=403, detail="Insufficient boost credits")
    
    # Check max 3 active boosts
    active_boosts = await db.posts.count_documents({
        "user_id": user["user_id"],
        "boost_end_time": {"$gt": datetime.now(timezone.utc).isoformat()}
    })
    
    if active_boosts >= 3:
        raise HTTPException(status_code=400, detail="Maximum 3 active boosts allowed")
    
    post = await db.posts.find_one({"post_id": boost_data.post_id, "user_id": user["user_id"]}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found or not yours")
    
    end_time = datetime.now(timezone.utc) + timedelta(hours=tier["duration_hours"])
    
    await db.posts.update_one(
        {"post_id": boost_data.post_id},
        {"$set": {"boost_multiplier": tier["multiplier"], "boost_end_time": end_time.isoformat()}}
    )
    
    await db.users.update_one({"user_id": user["user_id"]}, {"$inc": {"boost_credits": -tier["credits"]}})
    
    await db.boosts.insert_one({
        "boost_id": f"boost_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "post_id": boost_data.post_id,
        "tier": boost_data.boost_tier,
        "multiplier": tier["multiplier"],
        "start_time": datetime.now(timezone.utc).isoformat(),
        "end_time": end_time.isoformat()
    })
    
    return {"message": "Boost applied!", "end_time": end_time.isoformat(), "credits_remaining": user["boost_credits"] - tier["credits"]}

@api_router.post("/powerup/apply")
async def apply_power_up(request: Request, powerup_data: PowerUpPurchase):
    user = await get_current_user(request)
    
    if powerup_data.power_up_type not in POWER_UPS:
        raise HTTPException(status_code=400, detail="Invalid power-up type")
    
    # Check inventory
    inventory = await db.user_inventory.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not inventory or inventory.get(powerup_data.power_up_type, 0) < 1:
        raise HTTPException(status_code=403, detail="Power-up not in inventory")
    
    power_up = POWER_UPS[powerup_data.power_up_type]
    end_time = datetime.now(timezone.utc) + timedelta(hours=power_up["duration_hours"])
    
    if powerup_data.power_up_type == "shield":
        post = await db.posts.find_one({"post_id": powerup_data.post_id, "user_id": user["user_id"]}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        await db.posts.update_one({"post_id": powerup_data.post_id}, {"$set": {"shield_end_time": end_time.isoformat()}})
    
    elif powerup_data.power_up_type == "spotlight":
        post = await db.posts.find_one({"post_id": powerup_data.post_id, "user_id": user["user_id"]}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        await db.posts.update_one({"post_id": powerup_data.post_id}, {"$set": {"spotlight_end_time": end_time.isoformat()}})
    
    elif powerup_data.power_up_type == "visibility_surge":
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"visibility_surge_end": end_time.isoformat()}})
    
    # Decrement inventory
    await db.user_inventory.update_one(
        {"user_id": user["user_id"]},
        {"$inc": {powerup_data.power_up_type: -1}}
    )
    
    return {"message": f"{powerup_data.power_up_type} activated!", "end_time": end_time.isoformat()}

# ========================
# COSMETICS
# ========================

COSMETICS = {
    "themes": {
        "neon_red": {"name": "Neon Red Glow", "price": 500, "css": "neon-red"},
        "golden_elite": {"name": "Golden Elite", "price": 1000, "css": "golden-elite"},
        "dark_purple": {"name": "Dark Purple Aura", "price": 500, "css": "dark-purple"},
        "ice_blue": {"name": "Ice Blue", "price": 500, "css": "ice-blue"}
    },
    "badges": {
        "fire": {"name": "Fire Badge", "price": 300, "icon": "fire"},
        "crown": {"name": "Crown Badge", "price": 500, "icon": "crown"},
        "diamond": {"name": "Diamond Badge", "price": 800, "icon": "diamond"},
        "heart": {"name": "Heart Badge", "price": 300, "icon": "heart"}
    },
    "crowns": {
        "gold_crown": {"name": "Gold Crown", "price": 1500, "css": "gold-crown"},
        "flame_crown": {"name": "Flame Crown", "price": 2000, "css": "flame-crown"},
        "ice_crown": {"name": "Ice Crown", "price": 1500, "css": "ice-crown"}
    }
}

@api_router.get("/cosmetics")
async def get_cosmetics():
    return COSMETICS

@api_router.get("/user/{user_id}")
async def get_user_profile(user_id: str):
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    posts = await db.posts.find({"user_id": user_id, "is_public": True}, {"_id": 0}).sort("created_at", -1).limit(10).to_list(10)
    
    # Get rank
    higher = await db.users.count_documents({"weekly_votes": {"$gt": user.get("weekly_votes", 0)}})
    rank = higher + 1
    
    return {"user": user, "posts": posts, "rank": rank}

# ========================
# STRIPE PAYMENTS
# ========================

PACKAGES = {
    "boost_10": {"type": "boost_credits", "credits": 10, "price": 4.99},
    "boost_50": {"type": "boost_credits", "credits": 50, "price": 19.99},
    "boost_100": {"type": "boost_credits", "credits": 100, "price": 34.99},
    "elite_monthly": {"type": "subscription", "tier": "elite", "price": 14.99},
    "powerup_shield": {"type": "powerup", "item": "shield", "quantity": 3, "price": 4.99},
    "powerup_spotlight": {"type": "powerup", "item": "spotlight", "quantity": 3, "price": 7.99},
    "powerup_surge": {"type": "powerup", "item": "visibility_surge", "quantity": 3, "price": 4.99}
}

@api_router.post("/payments/checkout")
async def create_checkout(request: Request, checkout_data: CheckoutRequest):
    user = await get_current_user(request)
    
    if checkout_data.package_id not in PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid package")
    
    package = PACKAGES[checkout_data.package_id]
    
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    
    host_url = checkout_data.origin_url
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{host_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{host_url}/store"
    
    checkout_request = CheckoutSessionRequest(
        amount=package["price"],
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": user["user_id"],
            "package_id": checkout_data.package_id,
            "package_type": package["type"]
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    await db.payment_transactions.insert_one({
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "session_id": session.session_id,
        "user_id": user["user_id"],
        "package_id": checkout_data.package_id,
        "amount": package["price"],
        "currency": "usd",
        "status": "pending",
        "payment_status": "initiated",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"checkout_url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, request: Request):
    user = await get_current_user(request)
    
    transaction = await db.payment_transactions.find_one({"session_id": session_id, "user_id": user["user_id"]}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    if transaction["payment_status"] == "paid":
        return {"status": "complete", "payment_status": "paid"}
    
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    status = await stripe_checkout.get_checkout_status(session_id)
    
    if status.payment_status == "paid" and transaction["payment_status"] != "paid":
        # Process payment
        package = PACKAGES.get(transaction["package_id"])
        if package:
            if package["type"] == "boost_credits":
                await db.users.update_one({"user_id": user["user_id"]}, {"$inc": {"boost_credits": package["credits"]}})
            elif package["type"] == "subscription":
                await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"subscription_tier": "elite"}})
            elif package["type"] == "powerup":
                await db.user_inventory.update_one(
                    {"user_id": user["user_id"]},
                    {"$inc": {package["item"]: package["quantity"]}},
                    upsert=True
                )
        
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": "complete", "payment_status": "paid", "completed_at": datetime.now(timezone.utc).isoformat()}}
        )
    
    return {"status": status.status, "payment_status": status.payment_status}

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url="")
    
    try:
        event = await stripe_checkout.handle_webhook(body, signature)
        
        if event.payment_status == "paid":
            transaction = await db.payment_transactions.find_one({"session_id": event.session_id}, {"_id": 0})
            if transaction and transaction["payment_status"] != "paid":
                package = PACKAGES.get(transaction["package_id"])
                user_id = transaction["user_id"]
                
                if package:
                    if package["type"] == "boost_credits":
                        await db.users.update_one({"user_id": user_id}, {"$inc": {"boost_credits": package["credits"]}})
                    elif package["type"] == "subscription":
                        await db.users.update_one({"user_id": user_id}, {"$set": {"subscription_tier": "elite"}})
                    elif package["type"] == "powerup":
                        await db.user_inventory.update_one(
                            {"user_id": user_id},
                            {"$inc": {package["item"]: package["quantity"]}},
                            upsert=True
                        )
                
                await db.payment_transactions.update_one(
                    {"session_id": event.session_id},
                    {"$set": {"status": "complete", "payment_status": "paid", "completed_at": datetime.now(timezone.utc).isoformat()}}
                )
        
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}

@api_router.get("/user/inventory")
async def get_inventory(request: Request):
    user = await get_current_user(request)
    inventory = await db.user_inventory.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return inventory or {"shield": 0, "spotlight": 0, "visibility_surge": 0}

@api_router.get("/store/packages")
async def get_packages():
    return {"packages": PACKAGES, "boost_tiers": BOOST_TIERS, "power_ups": POWER_UPS}

# ========================
# IMAGES
# ========================

from fastapi.responses import FileResponse

@api_router.get("/images/{filename}")
async def get_image(filename: str):
    file_path = UPLOAD_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(file_path)

# ========================
# FOMO TRIGGERS
# ========================

@api_router.get("/fomo/check")
async def check_fomo_triggers(request: Request):
    user = await get_current_user(request)
    triggers = []
    
    # Check generation limit
    if user["subscription_tier"] == "free":
        remaining = 5 - user.get("daily_generation_count", 0)
        if remaining <= 1:
            triggers.append({"type": "generation_limit", "message": "Only 1 generation left today! Upgrade for unlimited."})
    
    # Check rank
    higher = await db.users.count_documents({"weekly_votes": {"$gt": user.get("weekly_votes", 0)}})
    rank = higher + 1
    
    if rank > 10 and rank <= 15:
        triggers.append({"type": "dropped_rank", "message": f"You dropped to #{rank}! Boost your posts to climb back."})
    
    if rank >= 40 and rank <= 50:
        triggers.append({"type": "danger_zone", "message": "DANGER ZONE! You're about to fall off the Top 50!"})
    
    # Check if Saturday (Final Push)
    if datetime.now(timezone.utc).weekday() == 5:
        triggers.append({"type": "final_push", "message": "FINAL PUSH! Saturday is your last chance this week!"})
    
    return {"triggers": triggers, "current_rank": rank}

# Include router and CORS
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
