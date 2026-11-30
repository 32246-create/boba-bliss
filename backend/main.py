import os
import json
import uuid
import asyncio
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from database import get_db, init_db, hash_password, verify_password
from auth import create_access_token, get_current_user, get_optional_user, require_admin
from realtime import event_bus

app = FastAPI(title="Boba Bliss API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

TOPPING_PRICES = {
    "Brown Sugar Boba": 20.0,
    "Crystal Konjac": 20.0,
    "Egg Pudding": 25.0,
    "Cream Cheese Foam": 30.0,
    "24K Gold Leaf": 45.0,
    "Aloe Vera": 20.0,
}

VALID_CATEGORIES = {"Milk Tea", "Fresh Tea", "Matcha", "Signature"}
VALID_ORDER_STATUSES = {"pending", "preparing", "delivering", "completed", "cancelled"}
VALID_PAYMENT_STATUSES = {"pending", "paid", "failed", "refunded"}


@app.on_event("startup")
def on_startup():
    init_db()


# ---------- Pydantic Schemas ----------
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=6, max_length=100)
    phone: str = ""
    address: str = ""


class LoginIn(BaseModel):
    email: str
    password: str


class ProfileUpdateIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = ""
    address: str = ""


class PasswordChangeIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=100)


class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    name_th: str = ""
    category: str
    price: float = Field(gt=0)
    description: str = Field(min_length=3)
    image_url: str = Field(min_length=1)
    is_bestseller: bool = False
    is_recommended: bool = False
    is_active: bool = True


class OrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=50)
    sweetness: str = "50%"
    ice_level: str = "Normal Ice"
    toppings: List[str] = []


class OrderCreateIn(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    customer_phone: str = Field(min_length=8, max_length=25)
    delivery_address: str = ""
    delivery_method: str = Field(pattern="^(delivery|pickup)$")
    payment_method: str = Field(pattern="^(promptpay|card|cod)$")
    promo_code: str = ""
    note: str = ""
    items: List[OrderItemIn] = Field(min_length=1)


class OrderUpdateIn(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = None


class IngredientIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    unit: str = Field(min_length=1, max_length=30)
    stock: float = Field(ge=0)
    min_threshold: float = Field(ge=0)


class IngredientAdjustIn(BaseModel):
    change_amount: float
    reason: str = Field(min_length=2, max_length=150)


class PromotionIn(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    description: str = ""
    discount_percent: float = Field(gt=0, le=90)
    min_order: float = Field(ge=0)
    expires_at: str
    is_active: bool = True


class SettingsUpdateIn(BaseModel):
    settings: dict


# ---------- Health & Real-Time SSE ----------
@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Boba Bliss API"}


@app.get("/api/events")
async def sse_events():
    q = event_bus.subscribe()

    async def generator():
        try:
            yield f"data: {json.dumps({'type': 'connected'})}\n\n"
            while True:
                try:
                    msg = await asyncio.wait_for(q.get(), timeout=25.0)
                    yield f"data: {msg}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            event_bus.unsubscribe(q)

    return StreamingResponse(generator(), media_type="text/event-stream")


# ---------- Auth Routes ----------
@app.post("/api/auth/register")
def register(body: RegisterIn):
    conn = get_db()
    email = body.email.strip().lower()
    if "@" not in email:
        conn.close()
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="This email is already registered.")
    now = datetime.now().isoformat()
    cur = conn.execute(
        "INSERT INTO users (name, email, password_hash, phone, address, role, created_at) VALUES (?, ?, ?, ?, ?, 'customer', ?)",
        (body.name.strip(), email, hash_password(body.password), body.phone.strip(), body.address.strip(), now),
    )
    conn.commit()
    user_id = cur.lastrowid
    user = dict(conn.execute("SELECT id, name, email, phone, address, role, created_at FROM users WHERE id = ?", (user_id,)).fetchone())
    conn.close()
    token = create_access_token(user_id, email, "customer")
    return {"token": token, "user": user}


@app.post("/api/auth/login")
def login(body: LoginIn):
    conn = get_db()
    email = body.email.strip().lower()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    if not row or not verify_password(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    user = {k: row[k] for k in ("id", "name", "email", "phone", "address", "role", "created_at")}
    token = create_access_token(row["id"], row["email"], row["role"])
    return {"token": token, "user": user}


@app.get("/api/auth/me")
def get_me(user: dict = Depends(get_current_user)):
    return {"user": user}


@app.put("/api/auth/profile")
def update_profile(body: ProfileUpdateIn, user: dict = Depends(get_current_user)):
    conn = get_db()
    conn.execute(
        "UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?",
        (body.name.strip(), body.phone.strip(), body.address.strip(), user["id"]),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT id, name, email, phone, address, role, created_at FROM users WHERE id = ?", (user["id"],)).fetchone())
    conn.close()
    return {"user": updated}


@app.put("/api/auth/password")
def change_password(body: PasswordChangeIn, user: dict = Depends(get_current_user)):
    conn = get_db()
    row = conn.execute("SELECT password_hash FROM users WHERE id = ?", (user["id"],)).fetchone()
    if not row or not verify_password(body.current_password, row["password_hash"]):
        conn.close()
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(body.new_password), user["id"]))
    conn.commit()
    conn.close()
    return {"message": "Password updated successfully."}


# ---------- Public Storefront Routes ----------
@app.get("/api/products")
def list_products(category: Optional[str] = None, search: Optional[str] = None, include_inactive: bool = False):
    conn = get_db()
    query = "SELECT * FROM products WHERE 1=1"
    params: list = []
    if not include_inactive:
        query += " AND is_active = 1"
    if category and category != "All":
        query += " AND category = ?"
        params.append(category)
    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(name_th) LIKE ? OR LOWER(description) LIKE ?)"
        like = f"%{search.strip().lower()}%"
        params.extend([like, like, like])
    query += " ORDER BY is_bestseller DESC, id ASC"
    rows = [dict(r) for r in conn.execute(query, params).fetchall()]
    conn.close()
    return {"products": rows, "toppings": TOPPING_PRICES}


@app.get("/api/products/{product_id}")
def get_product(product_id: int):
    conn = get_db()
    row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Product not found.")
    return {"product": dict(row), "toppings": TOPPING_PRICES}


@app.get("/api/favorites")
def get_favorites(user: dict = Depends(get_current_user)):
    conn = get_db()
    rows = conn.execute(
        """SELECT p.* FROM products p
           JOIN favorites f ON f.product_id = p.id
           WHERE f.user_id = ? AND p.is_active = 1
           ORDER BY f.created_at DESC""",
        (user["id"],),
    ).fetchall()
    conn.close()
    return {"favorites": [dict(r) for r in rows]}


@app.post("/api/favorites/{product_id}")
def toggle_favorite(product_id: int, user: dict = Depends(get_current_user)):
    conn = get_db()
    prod = conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
    if not prod:
        conn.close()
        raise HTTPException(status_code=404, detail="Product not found.")
    existing = conn.execute("SELECT 1 FROM favorites WHERE user_id = ? AND product_id = ?", (user["id"], product_id)).fetchone()
    if existing:
        conn.execute("DELETE FROM favorites WHERE user_id = ? AND product_id = ?", (user["id"], product_id))
        favorited = False
    else:
        conn.execute("INSERT INTO favorites (user_id, product_id, created_at) VALUES (?, ?, ?)", (user["id"], product_id, datetime.now().isoformat()))
        favorited = True
    conn.commit()
    conn.close()
    return {"favorited": favorited, "product_id": product_id}


@app.get("/api/promotions/public")
def get_public_promotions():
    conn = get_db()
    today = datetime.now().strftime("%Y-%m-%d")
    rows = conn.execute(
        "SELECT id, code, description, discount_percent, min_order, expires_at FROM promotions WHERE is_active = 1 AND expires_at >= ? ORDER BY discount_percent DESC",
        (today,),
    ).fetchall()
    conn.close()
    return {"promotions": [dict(r) for r in rows]}


class PromoValidateIn(BaseModel):
    code: str
    subtotal: float = Field(ge=0)


@app.post("/api/promotions/validate")
def validate_promo(body: PromoValidateIn):
    conn = get_db()
    code = body.code.strip().upper()
    promo = conn.execute("SELECT * FROM promotions WHERE UPPER(code) = ?", (code,)).fetchone()
    conn.close()
    if not promo or not promo["is_active"]:
        raise HTTPException(status_code=404, detail="Promo code is invalid or inactive.")
    today = datetime.now().strftime("%Y-%m-%d")
    if promo["expires_at"] < today:
        raise HTTPException(status_code=400, detail="This promo code has expired.")
    if body.subtotal < promo["min_order"]:
        raise HTTPException(status_code=400, detail=f"Minimum order of ฿{promo['min_order']:.0f} required for this code.")
    discount = round(body.subtotal * (promo["discount_percent"] / 100.0), 2)
    return {
        "valid": True,
        "code": promo["code"],
        "discount_percent": promo["discount_percent"],
        "discount_amount": discount,
        "description": promo["description"],
    }


@app.get("/api/settings")
def get_settings():
    conn = get_db()
    rows = conn.execute("SELECT key, value FROM store_settings").fetchall()
    conn.close()
    return {"settings": {r["key"]: r["value"] for r in rows}}


# ---------- Orders (Customer + Public Tracking) ----------
@app.post("/api/orders")
async def create_order(body: OrderCreateIn, user: Optional[dict] = Depends(get_optional_user)):
    if body.delivery_method == "delivery" and not body.delivery_address.strip():
        raise HTTPException(status_code=400, detail="Delivery address is required for delivery orders.")

    conn = get_db()
    subtotal = 0.0
    prepared_items = []

    for item in body.items:
        prod = conn.execute("SELECT * FROM products WHERE id = ? AND is_active = 1", (item.product_id,)).fetchone()
        if not prod:
            conn.close()
            raise HTTPException(status_code=400, detail=f"Product ID {item.product_id} is unavailable.")
        toppings_price = sum(TOPPING_PRICES.get(t, 0.0) for t in item.toppings)
        unit_price = float(prod["price"])
        line_total = round((unit_price + toppings_price) * item.quantity, 2)
        subtotal += line_total
        prepared_items.append({
            "product_id": prod["id"],
            "product_name": prod["name"],
            "product_image": prod["image_url"],
            "quantity": item.quantity,
            "unit_price": unit_price,
            "sweetness": item.sweetness,
            "ice_level": item.ice_level,
            "toppings": json.dumps(item.toppings),
            "toppings_price": toppings_price,
            "line_total": line_total,
            "category": prod["category"],
        })

    subtotal = round(subtotal, 2)
    discount_amount = 0.0
    promo_code = body.promo_code.strip().upper()
    if promo_code:
        promo = conn.execute("SELECT * FROM promotions WHERE UPPER(code) = ? AND is_active = 1", (promo_code,)).fetchone()
        today = datetime.now().strftime("%Y-%m-%d")
        if not promo or promo["expires_at"] < today:
            conn.close()
            raise HTTPException(status_code=400, detail="Invalid or expired promo code.")
        if subtotal < promo["min_order"]:
            conn.close()
            raise HTTPException(status_code=400, detail=f"Minimum order ฿{promo['min_order']:.0f} required for promo {promo_code}.")
        discount_amount = round(subtotal * (promo["discount_percent"] / 100.0), 2)

    total = round(max(0.0, subtotal - discount_amount), 2)
    now = datetime.now()
    now_iso = now.isoformat()
    order_number = f"BB-{now.strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    payment_status = "paid" if body.payment_method in ("promptpay", "card") else "pending"

    cur = conn.execute(
        """INSERT INTO orders (order_number, user_id, customer_name, customer_phone, delivery_address,
           delivery_method, payment_method, payment_status, status, promo_code, discount_amount,
           subtotal, total, note, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)""",
        (
            order_number,
            user["id"] if user else None,
            body.customer_name.strip(),
            body.customer_phone.strip(),
            body.delivery_address.strip() if body.delivery_method == "delivery" else "Pickup at Store",
            body.delivery_method,
            body.payment_method,
            payment_status,
            promo_code,
            discount_amount,
            subtotal,
            total,
            body.note.strip(),
            now_iso,
            now_iso,
        ),
    )
    order_id = cur.lastrowid

    for pi in prepared_items:
        conn.execute(
            """INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price,
               sweetness, ice_level, toppings, toppings_price, line_total)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                order_id,
                pi["product_id"],
                pi["product_name"],
                pi["product_image"],
                pi["quantity"],
                pi["unit_price"],
                pi["sweetness"],
                pi["ice_level"],
                pi["toppings"],
                pi["toppings_price"],
                pi["line_total"],
            ),
        )

    # Deduct basic inventory per cup ordered and log usage
    total_cups = sum(i["quantity"] for i in prepared_items)
    if total_cups > 0:
        deductions = [
            ("Okinawa Brown Sugar Pearls", round(0.05 * total_cups, 2)),
            ("Hokkaido Fresh Milk", round(0.18 * total_cups, 2)),
        ]
        for ing_name, amt in deductions:
            ing = conn.execute("SELECT id, stock FROM ingredients WHERE name = ?", (ing_name,)).fetchone()
            if ing:
                new_stock = max(0.0, round(ing["stock"] - amt, 2))
                conn.execute("UPDATE ingredients SET stock = ?, updated_at = ? WHERE id = ?", (new_stock, now_iso, ing["id"]))
                conn.execute(
                    "INSERT INTO ingredient_logs (ingredient_id, ingredient_name, change_amount, reason, created_at) VALUES (?, ?, ?, ?, ?)",
                    (ing["id"], ing_name, -amt, f"Order {order_number}", now_iso),
                )

    conn.commit()
    order_row = dict(conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone())
    items_rows = [dict(r) for r in conn.execute("SELECT * FROM order_items WHERE order_id = ?", (order_id,)).fetchall()]
    conn.close()

    order_row["items"] = items_rows
    await event_bus.publish("order_created", {"order_number": order_number, "total": total})
    await event_bus.publish("inventory_updated", {})
    return {"order": order_row}


def _attach_order_items(conn, orders_rows):
    result = []
    for o in orders_rows:
        od = dict(o)
        items = [dict(i) for i in conn.execute("SELECT * FROM order_items WHERE order_id = ?", (od["id"],)).fetchall()]
        for it in items:
            try:
                it["toppings"] = json.loads(it["toppings"]) if isinstance(it["toppings"], str) else it["toppings"]
            except Exception:
                it["toppings"] = []
        od["items"] = items
        result.append(od)
    return result


@app.get("/api/orders/my")
def get_my_orders(user: dict = Depends(get_current_user)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", (user["id"],)).fetchall()
    orders = _attach_order_items(conn, rows)
    conn.close()
    return {"orders": orders}


@app.get("/api/orders/track/{order_number}")
def track_order(order_number: str):
    conn = get_db()
    row = conn.execute("SELECT * FROM orders WHERE UPPER(order_number) = ?", (order_number.strip().upper(),)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Order number not found.")
    order = _attach_order_items(conn, [row])[0]
    conn.close()
    return {"order": order}


# ---------- Admin Routes ----------
@app.get("/api/admin/dashboard")
def admin_dashboard(_: dict = Depends(require_admin)):
    conn = get_db()
    now = datetime.now()
    today_prefix = now.strftime("%Y-%m-%d")
    month_prefix = now.strftime("%Y-%m")

    today_sales = conn.execute(
        "SELECT COALESCE(SUM(total), 0) FROM orders WHERE created_at LIKE ? AND status != 'cancelled'",
        (f"{today_prefix}%",),
    ).fetchone()[0]
    monthly_sales = conn.execute(
        "SELECT COALESCE(SUM(total), 0) FROM orders WHERE created_at LIKE ? AND status != 'cancelled'",
        (f"{month_prefix}%",),
    ).fetchone()[0]
    total_orders = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
    total_customers = conn.execute("SELECT COUNT(*) FROM users WHERE role = 'customer'").fetchone()[0]

    best_sellers = [
        dict(r)
        for r in conn.execute(
            """SELECT oi.product_name, SUM(oi.quantity) as total_qty, SUM(oi.line_total) as total_revenue
               FROM order_items oi
               JOIN orders o ON o.id = oi.order_id
               WHERE o.status != 'cancelled'
               GROUP BY oi.product_name
               ORDER BY total_qty DESC
               LIMIT 5"""
        ).fetchall()
    ]

    # 7-day sales trend
    sales_chart = []
    for d in range(6, -1, -1):
        day = (now - timedelta(days=d)).strftime("%Y-%m-%d")
        label = (now - timedelta(days=d)).strftime("%d %b")
        row = conn.execute(
            "SELECT COALESCE(SUM(total), 0) as sales, COUNT(*) as orders FROM orders WHERE created_at LIKE ? AND status != 'cancelled'",
            (f"{day}%",),
        ).fetchone()
        sales_chart.append({"date": label, "sales": round(row["sales"], 2), "orders": row["orders"]})

    # Category breakdown
    category_rows = conn.execute(
        """SELECT COALESCE(p.category, 'Signature') as category, SUM(oi.line_total) as revenue
           FROM order_items oi
           LEFT JOIN products p ON p.id = oi.product_id
           JOIN orders o ON o.id = oi.order_id
           WHERE o.status != 'cancelled'
           GROUP BY category"""
    ).fetchall()
    category_chart = [{"name": r["category"], "value": round(r["revenue"], 2)} for r in category_rows]

    low_stock_count = conn.execute("SELECT COUNT(*) FROM ingredients WHERE stock <= min_threshold").fetchone()[0]
    pending_orders_count = conn.execute("SELECT COUNT(*) FROM orders WHERE status IN ('pending', 'preparing')").fetchone()[0]

    conn.close()
    return {
        "today_sales": round(today_sales, 2),
        "monthly_sales": round(monthly_sales, 2),
        "total_orders": total_orders,
        "total_customers": total_customers,
        "low_stock_count": low_stock_count,
        "pending_orders_count": pending_orders_count,
        "best_sellers": best_sellers,
        "sales_chart": sales_chart,
        "category_chart": category_chart,
    }


@app.post("/api/admin/upload")
async def admin_upload(file: UploadFile = File(...), _: dict = Depends(require_admin)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}:
        raise HTTPException(status_code=400, detail="Unsupported image format.")
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)
    return {"url": f"/uploads/{filename}"}


@app.get("/api/admin/products")
def admin_list_products(_: dict = Depends(require_admin)):
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT * FROM products ORDER BY id DESC").fetchall()]
    conn.close()
    return {"products": rows}


@app.post("/api/admin/products")
async def admin_create_product(body: ProductIn, _: dict = Depends(require_admin)):
    if body.category not in VALID_CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category.")
    conn = get_db()
    now = datetime.now().isoformat()
    cur = conn.execute(
        """INSERT INTO products (name, name_th, category, price, description, image_url, is_bestseller, is_recommended, is_active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            body.name.strip(),
            body.name_th.strip(),
            body.category,
            body.price,
            body.description.strip(),
            body.image_url.strip(),
            1 if body.is_bestseller else 0,
            1 if body.is_recommended else 0,
            1 if body.is_active else 0,
            now,
        ),
    )
    conn.commit()
    prod = dict(conn.execute("SELECT * FROM products WHERE id = ?", (cur.lastrowid,)).fetchone())
    conn.close()
    await event_bus.publish("products_updated", {"id": prod["id"]})
    return {"product": prod}


@app.put("/api/admin/products/{product_id}")
async def admin_update_product(product_id: int, body: ProductIn, _: dict = Depends(require_admin)):
    if body.category not in VALID_CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category.")
    conn = get_db()
    existing = conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Product not found.")
    conn.execute(
        """UPDATE products SET name = ?, name_th = ?, category = ?, price = ?, description = ?,
           image_url = ?, is_bestseller = ?, is_recommended = ?, is_active = ? WHERE id = ?""",
        (
            body.name.strip(),
            body.name_th.strip(),
            body.category,
            body.price,
            body.description.strip(),
            body.image_url.strip(),
            1 if body.is_bestseller else 0,
            1 if body.is_recommended else 0,
            1 if body.is_active else 0,
            product_id,
        ),
    )
    conn.commit()
    prod = dict(conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone())
    conn.close()
    await event_bus.publish("products_updated", {"id": product_id})
    return {"product": prod}


@app.delete("/api/admin/products/{product_id}")
async def admin_delete_product(product_id: int, _: dict = Depends(require_admin)):
    conn = get_db()
    conn.execute("DELETE FROM products WHERE id = ?", (product_id,))
    conn.commit()
    conn.close()
    await event_bus.publish("products_updated", {"id": product_id})
    return {"deleted": True}


@app.get("/api/admin/orders")
def admin_list_orders(search: Optional[str] = None, status: Optional[str] = None, _: dict = Depends(require_admin)):
    conn = get_db()
    query = "SELECT * FROM orders WHERE 1=1"
    params: list = []
    if status and status != "all":
        query += " AND status = ?"
        params.append(status)
    if search:
        query += " AND (LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR customer_phone LIKE ?)"
        like = f"%{search.strip().lower()}%"
        params.extend([like, like, like])
    query += " ORDER BY created_at DESC"
    rows = conn.execute(query, params).fetchall()
    orders = _attach_order_items(conn, rows)
    conn.close()
    return {"orders": orders}


@app.put("/api/admin/orders/{order_id}")
async def admin_update_order(order_id: int, body: OrderUpdateIn, _: dict = Depends(require_admin)):
    conn = get_db()
    existing = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Order not found.")
    new_status = body.status if body.status else existing["status"]
    new_payment = body.payment_status if body.payment_status else existing["payment_status"]
    if new_status not in VALID_ORDER_STATUSES:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid order status.")
    if new_payment not in VALID_PAYMENT_STATUSES:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid payment status.")
    now = datetime.now().isoformat()
    conn.execute("UPDATE orders SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?", (new_status, new_payment, now, order_id))
    conn.commit()
    updated = _attach_order_items(conn, [conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()])[0]
    conn.close()
    await event_bus.publish("order_updated", {"order_number": updated["order_number"], "status": new_status})
    return {"order": updated}


@app.get("/api/admin/inventory")
def admin_inventory(_: dict = Depends(require_admin)):
    conn = get_db()
    items = [dict(r) for r in conn.execute("SELECT * FROM ingredients ORDER BY (stock <= min_threshold) DESC, name ASC").fetchall()]
    logs = [dict(r) for r in conn.execute("SELECT * FROM ingredient_logs ORDER BY created_at DESC LIMIT 50").fetchall()]
    conn.close()
    return {"ingredients": items, "logs": logs}


@app.post("/api/admin/inventory")
async def admin_create_ingredient(body: IngredientIn, _: dict = Depends(require_admin)):
    conn = get_db()
    now = datetime.now().isoformat()
    cur = conn.execute(
        "INSERT INTO ingredients (name, unit, stock, min_threshold, updated_at) VALUES (?, ?, ?, ?, ?)",
        (body.name.strip(), body.unit.strip(), body.stock, body.min_threshold, now),
    )
    ing_id = cur.lastrowid
    conn.execute(
        "INSERT INTO ingredient_logs (ingredient_id, ingredient_name, change_amount, reason, created_at) VALUES (?, ?, ?, 'Initial stock', ?)",
        (ing_id, body.name.strip(), body.stock, now),
    )
    conn.commit()
    item = dict(conn.execute("SELECT * FROM ingredients WHERE id = ?", (ing_id,)).fetchone())
    conn.close()
    await event_bus.publish("inventory_updated", {})
    return {"ingredient": item}


@app.put("/api/admin/inventory/{ing_id}/adjust")
async def admin_adjust_ingredient(ing_id: int, body: IngredientAdjustIn, _: dict = Depends(require_admin)):
    conn = get_db()
    ing = conn.execute("SELECT * FROM ingredients WHERE id = ?", (ing_id,)).fetchone()
    if not ing:
        conn.close()
        raise HTTPException(status_code=404, detail="Ingredient not found.")
    new_stock = round(ing["stock"] + body.change_amount, 2)
    if new_stock < 0:
        conn.close()
        raise HTTPException(status_code=400, detail="Stock cannot be negative.")
    now = datetime.now().isoformat()
    conn.execute("UPDATE ingredients SET stock = ?, updated_at = ? WHERE id = ?", (new_stock, now, ing_id))
    conn.execute(
        "INSERT INTO ingredient_logs (ingredient_id, ingredient_name, change_amount, reason, created_at) VALUES (?, ?, ?, ?, ?)",
        (ing_id, ing["name"], body.change_amount, body.reason.strip(), now),
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM ingredients WHERE id = ?", (ing_id,)).fetchone())
    conn.close()
    await event_bus.publish("inventory_updated", {})
    return {"ingredient": updated}


@app.get("/api/admin/customers")
def admin_customers(search: Optional[str] = None, _: dict = Depends(require_admin)):
    conn = get_db()
    query = """
        SELECT u.id, u.name, u.email, u.phone, u.address, u.created_at,
               COUNT(o.id) as order_count,
               COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total ELSE 0 END), 0) as total_spent
        FROM users u
        LEFT JOIN orders o ON o.user_id = u.id
        WHERE u.role = 'customer'
    """
    params: list = []
    if search:
        query += " AND (LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR u.phone LIKE ?)"
        like = f"%{search.strip().lower()}%"
        params.extend([like, like, like])
    query += " GROUP BY u.id ORDER BY total_spent DESC"
    rows = [dict(r) for r in conn.execute(query, params).fetchall()]
    conn.close()
    return {"customers": rows}


@app.get("/api/admin/customers/{customer_id}/orders")
def admin_customer_orders(customer_id: int, _: dict = Depends(require_admin)):
    conn = get_db()
    rows = conn.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", (customer_id,)).fetchall()
    orders = _attach_order_items(conn, rows)
    conn.close()
    return {"orders": orders}


@app.get("/api/admin/promotions")
def admin_list_promotions(_: dict = Depends(require_admin)):
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT * FROM promotions ORDER BY created_at DESC").fetchall()]
    conn.close()
    return {"promotions": rows}


@app.post("/api/admin/promotions")
async def admin_create_promotion(body: PromotionIn, _: dict = Depends(require_admin)):
    conn = get_db()
    code = body.code.strip().upper()
    if conn.execute("SELECT id FROM promotions WHERE UPPER(code) = ?", (code,)).fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Promo code already exists.")
    now = datetime.now().isoformat()
    cur = conn.execute(
        "INSERT INTO promotions (code, description, discount_percent, min_order, expires_at, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (code, body.description.strip(), body.discount_percent, body.min_order, body.expires_at, 1 if body.is_active else 0, now),
    )
    conn.commit()
    promo = dict(conn.execute("SELECT * FROM promotions WHERE id = ?", (cur.lastrowid,)).fetchone())
    conn.close()
    await event_bus.publish("promotions_updated", {})
    return {"promotion": promo}


@app.put("/api/admin/promotions/{promo_id}")
async def admin_update_promotion(promo_id: int, body: PromotionIn, _: dict = Depends(require_admin)):
    conn = get_db()
    if not conn.execute("SELECT id FROM promotions WHERE id = ?", (promo_id,)).fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Promotion not found.")
    conn.execute(
        "UPDATE promotions SET code = ?, description = ?, discount_percent = ?, min_order = ?, expires_at = ?, is_active = ? WHERE id = ?",
        (body.code.strip().upper(), body.description.strip(), body.discount_percent, body.min_order, body.expires_at, 1 if body.is_active else 0, promo_id),
    )
    conn.commit()
    promo = dict(conn.execute("SELECT * FROM promotions WHERE id = ?", (promo_id,)).fetchone())
    conn.close()
    await event_bus.publish("promotions_updated", {})
    return {"promotion": promo}


@app.delete("/api/admin/promotions/{promo_id}")
async def admin_delete_promotion(promo_id: int, _: dict = Depends(require_admin)):
    conn = get_db()
    conn.execute("DELETE FROM promotions WHERE id = ?", (promo_id,))
    conn.commit()
    conn.close()
    await event_bus.publish("promotions_updated", {})
    return {"deleted": True}


@app.put("/api/admin/settings")
async def admin_update_settings(body: SettingsUpdateIn, _: dict = Depends(require_admin)):
    conn = get_db()
    for k, v in body.settings.items():
        conn.execute("INSERT OR REPLACE INTO store_settings (key, value) VALUES (?, ?)", (str(k), str(v)))
    conn.commit()
    rows = conn.execute("SELECT key, value FROM store_settings").fetchall()
    conn.close()
    settings = {r["key"]: r["value"] for r in rows}
    await event_bus.publish("settings_updated", settings)
    return {"settings": settings}
