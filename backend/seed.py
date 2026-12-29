"""Idempotent seed script populating realistic college canteen menu items.

Run directly from the project root:
    python -m backend.seed
Or from inside backend/:
    python seed.py
"""

from __future__ import annotations

try:
    from .database import SessionLocal, init_db
    from .models import MenuCategory, MenuItem
except ImportError:
    from database import SessionLocal, init_db
    from models import MenuCategory, MenuItem

SEED_MENU_ITEMS: list[dict] = [
    # Breakfast
    {
        "name": "Masala Dosa",
        "description": "Crispy rice crepe stuffed with spiced potato masala, served with sambar and coconut chutney.",
        "category": MenuCategory.BREAKFAST,
        "price": 50.0,
        "prep_time_minutes": 8,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Chutney, Extra Ghee, Crisp Roast",
    },
    {
        "name": "Idli Sambar (2 pcs)",
        "description": "Soft steamed rice cakes with hot lentil sambar and fresh mint-coconut chutney.",
        "category": MenuCategory.BREAKFAST,
        "price": 30.0,
        "prep_time_minutes": 4,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Sambar, Podi & Ghee",
    },
    {
        "name": "Ven Pongal",
        "description": "Comforting ghee-roasted rice and moong dal tempered with black pepper, ginger, and cashews.",
        "category": MenuCategory.BREAKFAST,
        "price": 45.0,
        "prep_time_minutes": 5,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Ghee, Add Medu Vada",
    },
    # Snacks
    {
        "name": "Veg Puff",
        "description": "Flaky golden baked pastry filled with spiced mixed vegetables and pepper.",
        "category": MenuCategory.SNACKS,
        "price": 20.0,
        "prep_time_minutes": 2,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Warm It Up, Extra Ketchup",
    },
    {
        "name": "Punjabi Samosa (2 pcs)",
        "description": "Crisp triangular pastry stuffed with potato-pea filling, paired with sweet and spicy chutneys.",
        "category": MenuCategory.SNACKS,
        "price": 25.0,
        "prep_time_minutes": 3,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Spicy, Green Chutney, No Sweet Chutney",
    },
    {
        "name": "Paneer Kathi Roll",
        "description": "Char-grilled paneer strips tossed with peppers and mint mayo wrapped in a soft paratha.",
        "category": MenuCategory.SNACKS,
        "price": 70.0,
        "prep_time_minutes": 9,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Spicy, No Onion, Extra Cheese",
    },
    # Meals
    {
        "name": "Veg Fried Rice",
        "description": "Wok-tossed basmati rice with crunchy carrots, beans, spring onions, and soy-pepper glaze.",
        "category": MenuCategory.MEALS,
        "price": 80.0,
        "prep_time_minutes": 10,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Spicy, Schezwan Sauce, Add Egg",
    },
    {
        "name": "South Indian Meals",
        "description": "Steamed rice, sambar, rasam, poriyal, kootu, curd, pickle, and crisp appalam.",
        "category": MenuCategory.MEALS,
        "price": 90.0,
        "prep_time_minutes": 6,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Extra Rice, Extra Sambar, Add Sweet",
    },
    {
        "name": "Chole Bhature",
        "description": "Slow-simmered chickpea curry served with two fluffy fried bhature and pickled onions.",
        "category": MenuCategory.MEALS,
        "price": 75.0,
        "prep_time_minutes": 11,
        "is_available": False,
        "is_veg": True,
        "addon_options": "Extra Spicy, Extra Bhatura, No Onion",
    },
    # Beverages
    {
        "name": "Cold Coffee",
        "description": "Chilled espresso blended with milk, light cocoa, and creamy froth.",
        "category": MenuCategory.BEVERAGES,
        "price": 45.0,
        "prep_time_minutes": 4,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Less Sugar, No Ice, Extra Coffee Shot",
    },
    {
        "name": "Degree Filter Coffee",
        "description": "Traditional South Indian decoction coffee frothed hot in brass tumbler.",
        "category": MenuCategory.BEVERAGES,
        "price": 20.0,
        "prep_time_minutes": 3,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Less Sugar, Extra Strong, No Sugar",
    },
    {
        "name": "Mango Lassi",
        "description": "Thick sweet yogurt blended with ripe Alphonso mango pulp and a pinch of cardamom.",
        "category": MenuCategory.BEVERAGES,
        "price": 50.0,
        "prep_time_minutes": 3,
        "is_available": True,
        "is_veg": True,
        "addon_options": "Less Sugar, Less Ice",
    },
]


def seed_menu() -> int:
    """Insert missing default canteen menu items; returns number of rows added."""
    init_db()
    inserted = 0
    with SessionLocal() as db:
        existing_names = {row[0] for row in db.query(MenuItem.name).all()}
        for item_data in SEED_MENU_ITEMS:
            if item_data["name"] in existing_names:
                continue
            db.add(MenuItem(**item_data))
            inserted += 1
        if inserted:
            db.commit()
    return inserted


if __name__ == "__main__":
    count = seed_menu()
    print(f"Seed complete: added {count} new menu item(s).")
