from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import math
import secrets
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

# ---------- Config ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ.get("JWT_SECRET", "fallback-secret")
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15

app = FastAPI(title="KALIRR API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("kalirr")

# ---------- Helpers ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id, "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60 * 24),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def set_auth_cookies(response: Response, access: str, refresh: str):
    response.set_cookie("access_token", access, httponly=True, secure=False, samesite="lax", max_age=60 * 60 * 24, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True, secure=False, samesite="lax", max_age=60 * 60 * 24 * 7, path="/")

def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dlmb/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))

def clean_doc(doc: dict) -> dict:
    if not doc:
        return doc
    doc = {**doc}
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Tipo de token inválido")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return clean_doc(user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

# ---------- Models ----------
class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ForgotIn(BaseModel):
    email: EmailStr

class ResetIn(BaseModel):
    token: str
    password: str = Field(min_length=6)

class ListItem(BaseModel):
    name: str
    quantity: int = 1
    checked: bool = False
    product_id: Optional[str] = None
    market_id: Optional[str] = None
    price: Optional[float] = None

class ShoppingListIn(BaseModel):
    title: str
    items: List[ListItem] = []

class SearchHistoryIn(BaseModel):
    query: str

# ---------- Auth ----------
@api.post("/auth/register")
async def register(data: RegisterIn, response: Response):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email já cadastrado")
    uid = secrets.token_hex(12)
    doc = {
        "id": uid, "email": email, "name": data.name,
        "password_hash": hash_password(data.password),
        "role": "user", "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    access = create_access_token(uid, email)
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return clean_doc(doc)

@api.post("/auth/login")
async def login(data: LoginIn, request: Request, response: Response):
    email = data.email.lower()
    ip = request.client.host if request.client else "unknown"
    ident = f"{ip}:{email}"

    attempt = await db.login_attempts.find_one({"identifier": ident})
    if attempt and attempt.get("locked_until"):
        if datetime.fromisoformat(attempt["locked_until"]) > datetime.now(timezone.utc):
            raise HTTPException(429, "Muitas tentativas. Tente novamente em alguns minutos.")

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        fails = (attempt or {}).get("failed", 0) + 1
        update = {"identifier": ident, "failed": fails}
        if fails >= MAX_FAILED_ATTEMPTS:
            update["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()
            update["failed"] = 0
        await db.login_attempts.update_one({"identifier": ident}, {"$set": update}, upsert=True)
        raise HTTPException(401, "Email ou senha incorretos")

    await db.login_attempts.delete_one({"identifier": ident})
    access = create_access_token(user["id"], email)
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return clean_doc(user)

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"ok": True}

@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user

@api.post("/auth/forgot-password")
async def forgot_password(data: ForgotIn):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    # Always return token for demo (mocked email flow)
    if not user:
        return {"ok": True, "message": "Se o email existir, você receberá instruções", "demo_token": None}
    token = secrets.token_urlsafe(24)
    await db.password_reset_tokens.insert_one({
        "token": token, "user_id": user["id"],
        "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
        "used": False,
    })
    logger.info(f"[Password Reset] token for {email}: {token}")
    return {"ok": True, "message": "Token de redefinição gerado", "demo_token": token}

@api.post("/auth/reset-password")
async def reset_password(data: ResetIn):
    record = await db.password_reset_tokens.find_one({"token": data.token, "used": False})
    if not record:
        raise HTTPException(400, "Token inválido ou já usado")
    if datetime.fromisoformat(record["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(400, "Token expirado")
    await db.users.update_one({"id": record["user_id"]}, {"$set": {"password_hash": hash_password(data.password)}})
    await db.password_reset_tokens.update_one({"token": data.token}, {"$set": {"used": True}})
    return {"ok": True}

# ---------- Markets ----------
@api.get("/markets")
async def list_markets(lat: Optional[float] = None, lng: Optional[float] = None):
    docs = await db.markets.find({}, {"_id": 0}).to_list(500)
    if lat is not None and lng is not None:
        for d in docs:
            d["distance_km"] = round(haversine(lat, lng, d["lat"], d["lng"]), 2)
        docs.sort(key=lambda x: x["distance_km"])
    return docs

@api.get("/markets/{market_id}")
async def get_market(market_id: str):
    m = await db.markets.find_one({"id": market_id}, {"_id": 0})
    if not m:
        raise HTTPException(404, "Mercado não encontrado")
    prices = await db.prices.find({"market_id": market_id}, {"_id": 0}).to_list(1000)
    products_map = {p["id"]: p for p in await db.products.find({}, {"_id": 0}).to_list(1000)}
    items = []
    for p in prices:
        prod = products_map.get(p["product_id"])
        if prod:
            items.append({**prod, "price": p["price"]})
    m["products"] = items
    return m

# ---------- Products ----------
@api.get("/products")
async def list_products(q: Optional[str] = None, category: Optional[str] = None):
    query = {}
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    if category:
        query["category"] = category
    docs = await db.products.find(query, {"_id": 0}).to_list(500)
    # attach cheapest price
    for d in docs:
        prices = await db.prices.find({"product_id": d["id"]}, {"_id": 0}).to_list(100)
        if prices:
            cheapest = min(prices, key=lambda x: x["price"])
            d["best_price"] = cheapest["price"]
            d["price_count"] = len(prices)
        else:
            d["best_price"] = None
            d["price_count"] = 0
    return docs

@api.get("/products/{product_id}/prices")
async def product_prices(product_id: str, lat: Optional[float] = None, lng: Optional[float] = None):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(404, "Produto não encontrado")
    prices = await db.prices.find({"product_id": product_id}, {"_id": 0}).to_list(100)
    markets = {m["id"]: m for m in await db.markets.find({}, {"_id": 0}).to_list(500)}
    result = []
    for p in prices:
        m = markets.get(p["market_id"])
        if not m:
            continue
        item = {"market": m, "price": p["price"]}
        if lat is not None and lng is not None:
            item["distance_km"] = round(haversine(lat, lng, m["lat"], m["lng"]), 2)
        result.append(item)
    result.sort(key=lambda x: x["price"])
    return {"product": product, "offers": result}

@api.get("/categories")
async def categories():
    cats = await db.products.distinct("category")
    return sorted(cats)

# ---------- Favorites ----------
@api.get("/favorites")
async def get_favorites(user=Depends(get_current_user)):
    fav_products = await db.favorites.find({"user_id": user["id"], "type": "product"}, {"_id": 0}).to_list(500)
    fav_markets = await db.favorites.find({"user_id": user["id"], "type": "market"}, {"_id": 0}).to_list(500)
    product_ids = [f["item_id"] for f in fav_products]
    market_ids = [f["item_id"] for f in fav_markets]
    products = await db.products.find({"id": {"$in": product_ids}}, {"_id": 0}).to_list(500)
    for d in products:
        prices = await db.prices.find({"product_id": d["id"]}, {"_id": 0}).to_list(100)
        d["best_price"] = min((p["price"] for p in prices), default=None)
    markets = await db.markets.find({"id": {"$in": market_ids}}, {"_id": 0}).to_list(500)
    return {"products": products, "markets": markets}

@api.post("/favorites/{fav_type}/{item_id}")
async def add_favorite(fav_type: str, item_id: str, user=Depends(get_current_user)):
    if fav_type not in ("product", "market"):
        raise HTTPException(400, "Tipo inválido")
    await db.favorites.update_one(
        {"user_id": user["id"], "type": fav_type, "item_id": item_id},
        {"$set": {"created_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return {"ok": True}

@api.delete("/favorites/{fav_type}/{item_id}")
async def remove_favorite(fav_type: str, item_id: str, user=Depends(get_current_user)):
    await db.favorites.delete_one({"user_id": user["id"], "type": fav_type, "item_id": item_id})
    return {"ok": True}

# ---------- Shopping Lists ----------
@api.get("/lists")
async def get_lists(user=Depends(get_current_user)):
    docs = await db.shopping_lists.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs

@api.post("/lists")
async def create_list(data: ShoppingListIn, user=Depends(get_current_user)):
    doc = {
        "id": secrets.token_hex(10),
        "user_id": user["id"],
        "title": data.title,
        "items": [item.model_dump() for item in data.items],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.shopping_lists.insert_one(doc)
    return clean_doc(doc)

@api.get("/lists/{list_id}")
async def get_list(list_id: str, user=Depends(get_current_user)):
    doc = await db.shopping_lists.find_one({"id": list_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Lista não encontrada")
    return doc

@api.put("/lists/{list_id}")
async def update_list(list_id: str, data: ShoppingListIn, user=Depends(get_current_user)):
    res = await db.shopping_lists.update_one(
        {"id": list_id, "user_id": user["id"]},
        {"$set": {"title": data.title, "items": [item.model_dump() for item in data.items]}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Lista não encontrada")
    return await db.shopping_lists.find_one({"id": list_id}, {"_id": 0})

@api.delete("/lists/{list_id}")
async def delete_list(list_id: str, user=Depends(get_current_user)):
    await db.shopping_lists.delete_one({"id": list_id, "user_id": user["id"]})
    return {"ok": True}

@api.post("/lists/{list_id}/best-market")
async def best_market_for_list(list_id: str, user=Depends(get_current_user)):
    doc = await db.shopping_lists.find_one({"id": list_id, "user_id": user["id"]}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Lista não encontrada")
    items = doc.get("items", [])
    needed = {}  # product_id -> quantity (sum)
    manual_items = []
    for it in items:
        pid = it.get("product_id")
        qty = max(1, int(it.get("quantity", 1) or 1))
        if pid:
            needed[pid] = needed.get(pid, 0) + qty
        else:
            manual_items.append(it.get("name"))

    markets = await db.markets.find({}, {"_id": 0}).to_list(500)
    products_map = {p["id"]: p for p in await db.products.find({}, {"_id": 0}).to_list(1000)}

    results = []
    for m in markets:
        total = 0.0
        breakdown = []
        missing = []
        for pid, qty in needed.items():
            price_doc = await db.prices.find_one(
                {"market_id": m["id"], "product_id": pid}, {"_id": 0}
            )
            product = products_map.get(pid, {"name": pid})
            if price_doc:
                subtotal = price_doc["price"] * qty
                total += subtotal
                breakdown.append({
                    "product_id": pid, "name": product.get("name"),
                    "quantity": qty, "price": price_doc["price"],
                    "subtotal": round(subtotal, 2),
                })
            else:
                missing.append(product.get("name"))
        results.append({
            "market": m,
            "total": round(total, 2),
            "available": len(breakdown),
            "total_items": len(needed),
            "missing": missing,
            "breakdown": breakdown,
        })

    # Rank: more products available first, then lowest total
    results.sort(key=lambda r: (-r["available"], r["total"]))

    cheapest_total = results[0]["total"] if results and results[0]["available"] > 0 else 0
    most_expensive_total = max((r["total"] for r in results if r["available"] == len(needed) or r["available"] > 0), default=0)
    savings = round(max(0.0, most_expensive_total - cheapest_total), 2)

    return {
        "results": results,
        "manual_items": manual_items,
        "total_needed": len(needed),
        "savings": savings,
    }

# ---------- Search History ----------
@api.get("/search-history")
async def get_history(user=Depends(get_current_user)):
    docs = await db.search_history.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).limit(30).to_list(30)
    return docs

@api.post("/search-history")
async def add_history(data: SearchHistoryIn, user=Depends(get_current_user)):
    if not data.query.strip():
        return {"ok": True}
    await db.search_history.insert_one({
        "id": secrets.token_hex(8),
        "user_id": user["id"],
        "query": data.query.strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True}

@api.delete("/search-history")
async def clear_history(user=Depends(get_current_user)):
    await db.search_history.delete_many({"user_id": user["id"]})
    return {"ok": True}

# ---------- Health ----------
@api.get("/")
async def root():
    return {"app": "KALIRR", "status": "ok"}

app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Seed ----------
SAMPLE_MARKETS = [
    {"id": "m1", "name": "Atacadão", "brand": "Atacadão", "tagline": "Atacarejo", "price_multiplier": 0.88, "address": "Av. Brasil, 2500 - Jardins", "lat": -23.5680, "lng": -46.6830, "rating": 4.3, "image": "https://images.unsplash.com/photo-1601599561213-832382fd07ba?w=400"},
    {"id": "m2", "name": "Assaí Atacadista", "brand": "Assaí", "tagline": "Atacarejo", "price_multiplier": 0.92, "address": "Av. Paulista, 1000 - Bela Vista", "lat": -23.5613, "lng": -46.6565, "rating": 4.2, "image": "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=400"},
    {"id": "m3", "name": "Carrefour", "brand": "Carrefour", "tagline": "Hipermercado", "price_multiplier": 1.00, "address": "Rua das Flores, 123 - Centro", "lat": -23.5505, "lng": -46.6333, "rating": 4.5, "image": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400"},
    {"id": "m4", "name": "Extra", "brand": "Extra", "tagline": "Supermercado", "price_multiplier": 1.05, "address": "Rua Vergueiro, 800 - Vila Mariana", "lat": -23.5872, "lng": -46.6388, "rating": 4.0, "image": "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=400"},
    {"id": "m5", "name": "Pão de Açúcar", "brand": "Pão de Açúcar", "tagline": "Supermercado Premium", "price_multiplier": 1.15, "address": "Rua Augusta, 555 - Consolação", "lat": -23.5547, "lng": -46.6620, "rating": 4.7, "image": "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=400"},
    {"id": "m6", "name": "OXXO", "brand": "OXXO", "tagline": "Loja de conveniência", "price_multiplier": 1.28, "address": "Rua Oscar Freire, 200 - Pinheiros", "lat": -23.5630, "lng": -46.6700, "rating": 4.1, "image": "https://images.unsplash.com/photo-1534723452862-4c874018d66d?w=400"},
]

SAMPLE_PRODUCTS = [
    {"id": "p1", "name": "Arroz Branco 5kg", "category": "Grãos", "unit": "pacote", "image": "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300"},
    {"id": "p2", "name": "Feijão Carioca 1kg", "category": "Grãos", "unit": "pacote", "image": "https://images.unsplash.com/photo-1597857692389-bbe6f5f12b80?w=300"},
    {"id": "p3", "name": "Açúcar Refinado 1kg", "category": "Mercearia", "unit": "pacote", "image": "https://images.unsplash.com/photo-1610725664285-7c57e6eeac3f?w=300"},
    {"id": "p4", "name": "Café Torrado 500g", "category": "Bebidas", "unit": "pacote", "image": "https://images.unsplash.com/photo-1610889556528-9a770e32642f?w=300"},
    {"id": "p5", "name": "Óleo de Soja 900ml", "category": "Mercearia", "unit": "garrafa", "image": "https://images.unsplash.com/photo-1620031554519-9c2c4ecf07b9?w=300"},
    {"id": "p6", "name": "Leite Integral 1L", "category": "Laticínios", "unit": "caixa", "image": "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=300"},
    {"id": "p7", "name": "Pão Francês 1kg", "category": "Padaria", "unit": "kg", "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300"},
    {"id": "p8", "name": "Ovos Brancos 12un", "category": "Laticínios", "unit": "dúzia", "image": "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=300"},
    {"id": "p9", "name": "Banana Prata 1kg", "category": "Hortifruti", "unit": "kg", "image": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=300"},
    {"id": "p10", "name": "Maçã Gala 1kg", "category": "Hortifruti", "unit": "kg", "image": "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=300"},
    {"id": "p11", "name": "Tomate 1kg", "category": "Hortifruti", "unit": "kg", "image": "https://images.unsplash.com/photo-1546470427-227df1f3afd2?w=300"},
    {"id": "p12", "name": "Cebola 1kg", "category": "Hortifruti", "unit": "kg", "image": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=300"},
    {"id": "p13", "name": "Batata Inglesa 1kg", "category": "Hortifruti", "unit": "kg", "image": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=300"},
    {"id": "p14", "name": "Macarrão Espaguete 500g", "category": "Mercearia", "unit": "pacote", "image": "https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?w=300"},
    {"id": "p15", "name": "Molho de Tomate 340g", "category": "Mercearia", "unit": "lata", "image": "https://images.unsplash.com/photo-1608548840706-c01290e85a3a?w=300"},
    {"id": "p16", "name": "Frango Inteiro 1kg", "category": "Carnes", "unit": "kg", "image": "https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=300"},
    {"id": "p17", "name": "Carne Moída 500g", "category": "Carnes", "unit": "pacote", "image": "https://images.unsplash.com/photo-1603048719539-9ecb4aa395e3?w=300"},
    {"id": "p18", "name": "Refrigerante Cola 2L", "category": "Bebidas", "unit": "garrafa", "image": "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=300"},
    {"id": "p19", "name": "Água Mineral 1,5L", "category": "Bebidas", "unit": "garrafa", "image": "https://images.unsplash.com/photo-1560023907-5f339d5f8b76?w=300"},
    {"id": "p20", "name": "Sabão em Pó 1kg", "category": "Limpeza", "unit": "caixa", "image": "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=300"},
    {"id": "p21", "name": "Detergente 500ml", "category": "Limpeza", "unit": "frasco", "image": "https://images.unsplash.com/photo-1583947582886-f40ec95dd752?w=300"},
    {"id": "p22", "name": "Papel Higiênico 12un", "category": "Higiene", "unit": "pacote", "image": "https://images.unsplash.com/photo-1584556812952-905ffd0c611a?w=300"},
]

BASE_PRICES = {
    "p1": 28.90, "p2": 8.50, "p3": 4.90, "p4": 18.90, "p5": 7.49, "p6": 5.49, "p7": 12.90,
    "p8": 14.90, "p9": 5.99, "p10": 9.90, "p11": 7.99, "p12": 4.49, "p13": 5.99, "p14": 4.49,
    "p15": 3.79, "p16": 12.90, "p17": 18.90, "p18": 9.99, "p19": 3.49, "p20": 14.90,
    "p21": 3.99, "p22": 22.90,
}

async def seed():
    # Markets
    for m in SAMPLE_MARKETS:
        await db.markets.update_one({"id": m["id"]}, {"$set": m}, upsert=True)
    # Products
    for p in SAMPLE_PRODUCTS:
        await db.products.update_one({"id": p["id"]}, {"$set": p}, upsert=True)
    # Prices: each product priced at every market with small variance
    import random
    rnd = random.Random(42)
    for prod in SAMPLE_PRODUCTS:
        base = BASE_PRICES.get(prod["id"], 10.0)
        for mk in SAMPLE_MARKETS:
            variance = rnd.uniform(-0.08, 0.08)
            multiplier = mk.get("price_multiplier", 1.0)
            price = round(base * multiplier * (1 + variance), 2)
            await db.prices.update_one(
                {"product_id": prod["id"], "market_id": mk["id"]},
                {"$set": {"product_id": prod["id"], "market_id": mk["id"], "price": price}},
                upsert=True,
            )
    # Admin user
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@kalirr.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": "admin-001", "email": admin_email, "name": "Admin KALIRR",
            "password_hash": hash_password(admin_password),
            "role": "admin", "created_at": datetime.now(timezone.utc).isoformat(),
        })
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.markets.create_index("id", unique=True)
    await db.products.create_index("id", unique=True)
    await db.favorites.create_index([("user_id", 1), ("type", 1), ("item_id", 1)], unique=True)
    await seed()
    logger.info("KALIRR seeded successfully")

@app.on_event("shutdown")
async def on_shutdown():
    client.close()
