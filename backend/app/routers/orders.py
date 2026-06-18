from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import List
from datetime import datetime
from app.database import get_db
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.customer import Customer

router = APIRouter(prefix="/api/orders", tags=["orders"])


class OrderItemInputModel(BaseModel):
    product_id: int
    quantity: int = Field(ge=1)


class OrderInput(BaseModel):
    customer_id: int
    items: List[OrderItemInputModel] = Field(min_length=1)


def serialize_order(order: Order) -> dict:
    items = []
    for item in order.items:
        items.append({
            "id": item.id,
            "product_id": item.product_id,
            "product_name": item.product.name if item.product else "Unknown",
            "sku": item.product.sku if item.product else "",
            "quantity": item.quantity,
            "unit_price": float(item.unit_price),
            "subtotal": float(item.unit_price) * item.quantity,
        })
    return {
        "id": order.id,
        "customer_id": order.customer_id,
        "customer_name": order.customer.name if order.customer else "Unknown",
        "customer_email": order.customer.email if order.customer else "",
        "status": order.status,
        "total_amount": float(order.total_amount),
        "items": items,
        "created_at": order.created_at.isoformat() if order.created_at else datetime.now().isoformat(),
    }


@router.get("", response_model=list[dict])
def list_orders(db: Session = Depends(get_db)):
    orders = db.query(Order).order_by(Order.created_at.desc()).all()
    return [serialize_order(o) for o in orders]


@router.post("", status_code=201)
def create_order(payload: OrderInput, db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.id == payload.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail={"error": "Customer not found"})

    total = 0.0
    order_items_data = []

    for item_input in payload.items:
        product = db.query(Product).filter(Product.id == item_input.product_id).with_for_update().first()
        if not product:
            raise HTTPException(status_code=404, detail={"error": f"Product ID {item_input.product_id} not found"})
        if product.quantity < item_input.quantity:
            raise HTTPException(
                status_code=400,
                detail={"error": f"Insufficient stock for '{product.name}'. Available: {product.quantity}, requested: {item_input.quantity}"}
            )
        order_items_data.append((product, item_input.quantity, float(product.price)))
        total += float(product.price) * item_input.quantity

    order = Order(customer_id=payload.customer_id, total_amount=total, status="pending")
    db.add(order)
    db.flush()

    for product, qty, unit_price in order_items_data:
        order_item = OrderItem(
            order_id=order.id,
            product_id=product.id,
            quantity=qty,
            unit_price=unit_price,
        )
        db.add(order_item)
        product.quantity -= qty

    db.commit()
    db.refresh(order)
    return serialize_order(order)


@router.get("/{order_id}")
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail={"error": "Order not found"})
    return serialize_order(order)


@router.delete("/{order_id}", status_code=204)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail={"error": "Order not found"})
    db.delete(order)
    db.commit()
