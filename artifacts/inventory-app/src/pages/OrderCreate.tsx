import { useState } from "react";
import { useListCustomers, useListProducts, useCreateOrder, getListOrdersQueryKey, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Trash2, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function OrderCreate() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createOrder = useCreateOrder();
  
  const { data: customers, isLoading: loadingCustomers } = useListCustomers();
  const { data: products, isLoading: loadingProducts } = useListProducts();

  const [customerId, setCustomerId] = useState<string>("");
  const [items, setItems] = useState<{ productId: string, quantity: number }[]>([]);

  const handleAddItem = () => setItems([...items, { productId: "", quantity: 1 }]);
  const handleRemoveItem = (index: number) => setItems(items.filter((_, i) => i !== index));
  const handleItemChange = (index: number, field: 'productId' | 'quantity', value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const calculateTotal = () => {
    return items.reduce((total, item) => {
      const product = products?.find(p => p.id.toString() === item.productId);
      return total + (product ? product.price * item.quantity : 0);
    }, 0);
  };

  const handleSubmit = () => {
    if (!customerId) return toast({ title: "Error", description: "Please select a customer", variant: "destructive" });
    if (items.length === 0 || items.some(i => !i.productId || i.quantity < 1)) {
      return toast({ title: "Error", description: "Please add valid items", variant: "destructive" });
    }

    createOrder.mutate({
      data: {
        customer_id: parseInt(customerId),
        items: items.map(i => ({ product_id: parseInt(i.productId), quantity: i.quantity }))
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Order created successfully" });
        setLocation("/orders");
      },
      onError: (err: any) => {
        toast({ title: "Failed to create order", description: err?.data?.error || "Unknown error", variant: "destructive" });
      }
    });
  };

  if (loadingCustomers || loadingProducts) return <div>Loading...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/orders"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Create Order</h2>
          <p className="text-muted-foreground">Draft a new fulfillment order.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a customer" />
            </SelectTrigger>
            <SelectContent>
              {customers?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name} ({c.email})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Order Items</CardTitle>
          <Button variant="outline" size="sm" onClick={handleAddItem}><Plus className="h-4 w-4 mr-2" /> Add Item</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-lg">
              No items added. Click Add Item to start.
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="flex gap-4 items-end bg-secondary/30 p-4 rounded-lg">
                  <div className="flex-1">
                    <label className="text-xs font-medium mb-2 block">Product</label>
                    <Select value={item.productId} onValueChange={(val) => handleItemChange(index, 'productId', val)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.map(p => (
                          <SelectItem key={p.id} value={p.id.toString()}>
                            {p.name} - ${p.price} ({p.quantity} in stock)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-32">
                    <label className="text-xs font-medium mb-2 block">Quantity</label>
                    <Input 
                      type="number" 
                      min="1" 
                      value={item.quantity} 
                      onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)} 
                    />
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(index)} className="mb-0.5">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
              
              <div className="flex justify-between items-center pt-4 border-t mt-6">
                <div className="text-xl font-bold">Total</div>
                <div className="text-2xl font-mono">${calculateTotal().toFixed(2)}</div>
              </div>
            </div>
          )}
          
          <div className="flex justify-end pt-6">
            <Button onClick={handleSubmit} disabled={createOrder.isPending || items.length === 0} size="lg">
              {createOrder.isPending ? "Creating..." : "Submit Order"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
