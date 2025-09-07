# scripts/seed_access_rules.py
# Used for midterm submission to seed AccessRule table with static rules
from app import app, db, AccessRule

# Static access rules to seed
static_rules = {
    "friend":   ["social"],
    "hr":       ["legal", "social"],
    "admin":    ["legal", "social", "religious"]
}

# Seed the AccessRule table
with app.app_context():
    for role, contexts in static_rules.items():
        for ctx in contexts:
            if not AccessRule.query.filter_by(role=role, context=ctx).first():
                db.session.add(AccessRule(role=role, context=ctx))
    db.session.commit()
    print("AccessRule table seeded!")
