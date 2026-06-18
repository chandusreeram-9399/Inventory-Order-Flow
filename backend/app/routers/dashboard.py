from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.product import Product
from app.models.customer import Customer
from app.models.order import Order, OrderItem

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

LOW_STOCK_THRESHOLD = 10


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_customers = db.query(func.count(Customer.id)).scalar() or 0
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_revenue = db.query(func.sum(Order.total_amount)).scalar() or 0
    low_stock_count = db.query(func.count(Product.id)).filter(
        Product.quantity < LOW_STOCK_THRESHOLD
    ).scalar() or 0

    return {
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_revenue": float(total_revenue),
        "low_stock_count": low_stock_count,
    }


@router.get("/low-stock")
def get_low_stock_products(db: Session = Depends(get_db)):
    from datetime import datetime
    products = db.query(Product).filter(
        Product.quantity < LOW_STOCK_THRESHOLD
    ).order_by(Product.quantity.asc()).limit(20).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "sku": p.sku,
            "price": float(p.price),
            "quantity": p.quantity,
            "created_at": p.created_at.isoformat() if p.created_at else datetime.now().isoformat(),
        }
        for p in products
    ]


@router.get("/recent-orders")
def get_recent_orders(db: Session = Depends(get_db)):
    from datetime import datetime
    orders = db.query(Order).order_by(Order.created_at.desc()).limit(5).all()
    result = []
    for order in orders:
        items = [
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product.name if item.product else "Unknown",
                "sku": item.product.sku if item.product else "",
                "quantity": item.quantity,
                "unit_price": float(item.unit_price),
                "subtotal": float(item.unit_price) * item.quantity,
            }
            for item in order.items
        ]
        result.append({
            "id": order.id,
            "customer_id": order.customer_id,
            "customer_name": order.customer.name if order.customer else "Unknown",
            "customer_email": order.customer.email if order.customer else "",
            "status": order.status,
            "total_amount": float(order.total_amount),
            "items": items,
            "created_at": order.created_at.isoformat() if order.created_at else datetime.now().isoformat(),
        })
    return result
