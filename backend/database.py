import sqlite3
import os
import hashlib
import secrets
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(__file__), "boba_bliss.db")


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, hashed = stored.split("$", 1)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
        return secrets.compare_digest(dk.hex(), hashed)
    except Exception:
        return False


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        phone TEXT DEFAULT '',
        address TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'customer',
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        name_th TEXT DEFAULT '',
        category TEXT NOT NULL,
        price REAL NOT NULL,
        description TEXT NOT NULL,
        image_url TEXT NOT NULL,
        is_bestseller INTEGER DEFAULT 0,
        is_recommended INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, product_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS promotions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        description TEXT DEFAULT '',
        discount_percent REAL NOT NULL,
        min_order REAL DEFAULT 0,
        expires_at TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT UNIQUE NOT NULL,
        user_id INTEGER,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        delivery_address TEXT DEFAULT '',
        delivery_method TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT NOT NULL DEFAULT 'pending',
        status TEXT NOT NULL DEFAULT 'pending',
        promo_code TEXT DEFAULT '',
        discount_amount REAL DEFAULT 0,
        subtotal REAL NOT NULL,
        total REAL NOT NULL,
        note TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_id INTEGER,
        product_name TEXT NOT NULL,
        product_image TEXT DEFAULT '',
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        sweetness TEXT NOT NULL,
        ice_level TEXT NOT NULL,
        toppings TEXT DEFAULT '[]',
        toppings_price REAL DEFAULT 0,
        line_total REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ingredients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        unit TEXT NOT NULL,
        stock REAL NOT NULL DEFAULT 0,
        min_threshold REAL NOT NULL DEFAULT 10,
        updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ingredient_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ingredient_id INTEGER NOT NULL,
        ingredient_name TEXT NOT NULL,
        change_amount REAL NOT NULL,
        reason TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS store_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );
    """)

    now = datetime.now()
    now_iso = now.isoformat()

    # Seed users if empty
    if cur.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        users = [
            ("Boba Bliss Admin", "admin@bobabliss.com", hash_password("Admin123!"), "089-999-8888", "Boba Bliss Flagship, Siam Paragon, Bangkok", "admin", (now - timedelta(days=60)).isoformat()),
            ("Nattapong Chaiyaporn", "customer@bobabliss.com", hash_password("Customer123!"), "081-234-5678", "99/12 Sukhumvit 24, Khlong Toei, Bangkok 10110", "customer", (now - timedelta(days=25)).isoformat()),
            ("Pimchanok Srisai", "pim@example.com", hash_password("Customer123!"), "082-345-6789", "45 Thonglor Soi 13, Watthana, Bangkok 10110", "customer", (now - timedelta(days=14)).isoformat()),
            ("Kittipong Wattana", "kitti@example.com", hash_password("Customer123!"), "085-678-9012", "188 Silom Road, Bang Rak, Bangkok 10500", "customer", (now - timedelta(days=5)).isoformat()),
        ]
        cur.executemany(
            "INSERT INTO users (name, email, password_hash, phone, address, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            users,
        )

    # Seed products if empty
    if cur.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
        products = [
            ("Royal Gold Leaf Brown Sugar Boba", "ชานมไข่มุกบราวน์ชูการ์ทองคำ", "Signature", 165.0,
             "Slow-simmered Okinawa brown sugar pearls, Hokkaido fresh milk, caramelized brûlée cream cheese foam, and 24K edible gold flakes.",
             "/images/signature.jpg", 1, 1, 1, now_iso),
            ("Imperial Tiger Pearl Milk Tea", "ชานมเสือพ่นไฟไข่มุกพรีเมียม", "Signature", 145.0,
             "Signature roasted Assam & Ceylon blend with warm amber tapioca pearls and velvety caramel swirl.",
             "/images/hero-boba.jpg", 1, 1, 1, now_iso),
            ("Assam Velvet Milk Tea", "ชานมอัสสัมเวลเวท", "Milk Tea", 115.0,
             "Single-origin Assam black tea steeped to perfection, balanced with silky milk and classic honey boba.",
             "/images/milk-tea.jpg", 1, 0, 1, now_iso),
            ("Roasted Oolong Caramel Milk Tea", "ชานมอู่หลงคั่วคาราเมล", "Milk Tea", 125.0,
             "Deeply roasted Taiwanese Dong Ding oolong infused with house-made salted caramel.",
             "/images/milk-tea.jpg", 0, 1, 1, now_iso),
            ("Uji Ceremonial Matcha Latte", "มัทฉะลาเต้เกรดพิธีการอุจิ", "Matcha", 155.0,
             "First-harvest Uji ceremonial matcha whisked to order over creamy milk and crystal konjac pearls.",
             "/images/matcha.jpg", 1, 1, 1, now_iso),
            ("Kyoto Matcha Cream Cheese", "มัทฉะครีมชีสพรีเมียม", "Matcha", 165.0,
             "Rich Japanese Uji matcha crowned with our signature savory-sweet Hokkaido cheese foam.",
             "/images/matcha.jpg", 0, 1, 1, now_iso),
            ("Golden Peach Honey Oolong", "ชาอู่หลงพีชน้ำผึ้งทองคำ", "Fresh Tea", 120.0,
             "Crisp cold-brewed high mountain oolong with white peach nectar, wildflower honey, and crystal boba.",
             "/images/fresh-tea.jpg", 1, 0, 1, now_iso),
            ("Yuzu Jasmine Blossom Tea", "ชาจัสมินยูซุ", "Fresh Tea", 130.0,
             "Fragrant jasmine green tea brightened with Japanese Kochi yuzu citrus and aloe pearls.",
             "/images/fresh-tea.jpg", 0, 1, 1, now_iso),
        ]
        cur.executemany(
            "INSERT INTO products (name, name_th, category, price, description, image_url, is_bestseller, is_recommended, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            products,
        )

    # Seed promotions
    if cur.execute("SELECT COUNT(*) FROM promotions").fetchone()[0] == 0:
        promos = [
            ("BLISS20", "Luxury Welcome — 20% off your order", 20.0, 150.0, (now + timedelta(days=30)).strftime("%Y-%m-%d"), 1, now_iso),
            ("GOLD15", "Golden Hour Special — 15% off all drinks", 15.0, 0.0, (now + timedelta(days=45)).strftime("%Y-%m-%d"), 1, now_iso),
            ("VIP30", "VIP Signature Tasting — 30% off orders over ฿300", 30.0, 300.0, (now + timedelta(days=15)).strftime("%Y-%m-%d"), 1, now_iso),
        ]
        cur.executemany(
            "INSERT INTO promotions (code, description, discount_percent, min_order, expires_at, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            promos,
        )

    # Seed inventory ingredients
    if cur.execute("SELECT COUNT(*) FROM ingredients").fetchone()[0] == 0:
        ingredients = [
            ("Okinawa Brown Sugar Pearls", "kg", 24.5, 8.0, now_iso),
            ("Assam Black Tea Leaves", "kg", 15.0, 5.0, now_iso),
            ("Uji Ceremonial Matcha Powder", "kg", 4.2, 5.0, now_iso),
            ("Hokkaido Fresh Milk", "L", 42.0, 15.0, now_iso),
            ("Crystal Konjac Pearls", "kg", 12.0, 5.0, now_iso),
            ("Cream Cheese Foam Base", "L", 7.5, 8.0, now_iso),
            ("Taiwanese Roasted Oolong", "kg", 11.0, 4.0, now_iso),
            ("24K Edible Gold Leaf", "sheets", 85.0, 20.0, now_iso),
        ]
        cur.executemany(
            "INSERT INTO ingredients (name, unit, stock, min_threshold, updated_at) VALUES (?, ?, ?, ?, ?)",
            ingredients,
        )
        cur.execute(
            "INSERT INTO ingredient_logs (ingredient_id, ingredient_name, change_amount, reason, created_at) VALUES (1, 'Okinawa Brown Sugar Pearls', 25.0, 'Initial stock', ?)",
            (now_iso,),
        )

    # Seed store settings
    if cur.execute("SELECT COUNT(*) FROM store_settings").fetchone()[0] == 0:
        settings = [
            ("store_name", "Boba Bliss"),
            ("tagline", "Milk Tea • More Happiness"),
            ("hero_title", "Good Tea Good Mood"),
            ("hero_subtitle", "Handcrafted luxury bubble tea brewed from single-origin leaves, slow-simmered Okinawa pearls, and velvety golden cream."),
            ("logo_url", ""),
            ("banner_url", "/images/hero-boba.jpg"),
            ("phone", "02-888-9999"),
            ("email", "concierge@bobabliss.com"),
            ("address", "G Floor, Siam Paragon Luxury Wing, Pathum Wan, Bangkok 10330"),
            ("line_id", "@BobaBlissOfficial"),
            ("instagram", "@bobabliss.th"),
            ("facebook", "Boba Bliss Thailand"),
            ("about_story", "Founded in Bangkok with a devotion to artisanal tea craftsmanship, Boba Bliss elevates everyday bubble tea into a refined luxury ritual."),
        ]
        cur.executemany("INSERT INTO store_settings (key, value) VALUES (?, ?)", settings)

    # Seed sample orders for rich dashboard analytics
    if cur.execute("SELECT COUNT(*) FROM orders").fetchone()[0] == 0:
        sample_orders = [
            ("BB-20261130-1001", 2, "Nattapong Chaiyaporn", "081-234-5678", "99/12 Sukhumvit 24, Bangkok", "delivery", "promptpay", "paid", "completed", "", 0.0, 330.0, 330.0, "Less ice please", (now - timedelta(hours=3)).isoformat(), now_iso),
            ("BB-20261130-1002", 3, "Pimchanok Srisai", "082-345-6789", "45 Thonglor Soi 13, Bangkok", "delivery", "card", "paid", "delivering", "GOLD15", 46.5, 310.0, 263.5, "", (now - timedelta(hours=1)).isoformat(), now_iso),
            ("BB-20261130-1003", 4, "Kittipong Wattana", "085-678-9012", "Pickup at Siam Paragon", "pickup", "promptpay", "paid", "preparing", "", 0.0, 165.0, 165.0, "", (now - timedelta(minutes=25)).isoformat(), now_iso),
            ("BB-20261129-0988", 2, "Nattapong Chaiyaporn", "081-234-5678", "99/12 Sukhumvit 24, Bangkok", "delivery", "promptpay", "paid", "completed", "", 0.0, 450.0, 450.0, "", (now - timedelta(days=1)).isoformat(), (now - timedelta(days=1)).isoformat()),
            ("BB-20261128-0954", 3, "Pimchanok Srisai", "082-345-6789", "45 Thonglor Soi 13, Bangkok", "delivery", "card", "paid", "completed", "", 0.0, 290.0, 290.0, "", (now - timedelta(days=2)).isoformat(), (now - timedelta(days=2)).isoformat()),
            ("BB-20261127-0912", 4, "Kittipong Wattana", "085-678-9012", "188 Silom Road, Bangkok", "delivery", "cod", "paid", "completed", "", 0.0, 380.0, 380.0, "", (now - timedelta(days=3)).isoformat(), (now - timedelta(days=3)).isoformat()),
            ("BB-20261126-0877", 2, "Nattapong Chaiyaporn", "081-234-5678", "99/12 Sukhumvit 24, Bangkok", "pickup", "promptpay", "paid", "completed", "", 0.0, 240.0, 240.0, "", (now - timedelta(days=4)).isoformat(), (now - timedelta(days=4)).isoformat()),
        ]
        cur.executemany(
            """INSERT INTO orders (order_number, user_id, customer_name, customer_phone, delivery_address,
               delivery_method, payment_method, payment_status, status, promo_code, discount_amount,
               subtotal, total, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            sample_orders,
        )
        sample_items = [
            (1, 1, "Royal Gold Leaf Brown Sugar Boba", "/images/signature.jpg", 2, 165.0, "50%", "Less Ice", '["Brown Sugar Boba"]', 0.0, 330.0),
            (2, 5, "Uji Ceremonial Matcha Latte", "/images/matcha.jpg", 2, 155.0, "25%", "Normal Ice", '["Crystal Konjac"]', 0.0, 310.0),
            (3, 1, "Royal Gold Leaf Brown Sugar Boba", "/images/signature.jpg", 1, 165.0, "75%", "Normal Ice", '[]', 0.0, 165.0),
            (4, 2, "Imperial Tiger Pearl Milk Tea", "/images/hero-boba.jpg", 3, 145.0, "50%", "Normal Ice", '["Brown Sugar Boba"]', 5.0, 450.0),
            (5, 3, "Assam Velvet Milk Tea", "/images/milk-tea.jpg", 2, 115.0, "50%", "Less Ice", '["Egg Pudding"]', 30.0, 290.0),
            (6, 7, "Golden Peach Honey Oolong", "/images/fresh-tea.jpg", 2, 120.0, "25%", "Normal Ice", '["Crystal Konjac"]', 15.0, 270.0),
            (6, 3, "Assam Velvet Milk Tea", "/images/milk-tea.jpg", 1, 110.0, "50%", "Normal Ice", '[]', 0.0, 110.0),
            (7, 7, "Golden Peach Honey Oolong", "/images/fresh-tea.jpg", 2, 120.0, "50%", "Less Ice", '[]', 0.0, 240.0),
        ]
        cur.executemany(
            """INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, unit_price,
               sweetness, ice_level, toppings, toppings_price, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            sample_items,
        )

    conn.commit()
    conn.close()
