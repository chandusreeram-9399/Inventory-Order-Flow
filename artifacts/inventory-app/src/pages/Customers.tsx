import { useState } from "react";
import { useListCustomers, getListCustomersQueryKey, useCreateCustomer, useDeleteCustomer, useGetCustomer, getGetCustomerQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { motion } from "framer-motion";

const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  phone: z.string().min(1, "Phone is required"),
});

export default function Customers() {
  const { data: customers, isLoading } = useListCustomers();
  const deleteCustomer = useDeleteCustomer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const handleDelete = (id: number) => {
    if (confirm("Are you sure?")) {
      deleteCustomer.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
          toast({ title: "Customer deleted" });
        }
      });
    }
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Customers</h2>
          <p className="text-muted-foreground">Manage client directory and contact information.</p>
        </div>
        <CustomerCreateDialog />
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="w-[120px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers?.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell className="font-medium">{customer.name}</TableCell>
                <TableCell className="font-mono text-sm">{customer.email}</TableCell>
                <TableCell className="font-mono text-sm">{customer.phone}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => setSelectedCustomerId(customer.id)}>
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(customer.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {customers?.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No customers found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {selectedCustomerId !== null && (
        <CustomerDetailsDialog id={selectedCustomerId} onClose={() => setSelectedCustomerId(null)} />
      )}
    </motion.div>
  );
}

function CustomerCreateDialog() {
  const [open, setOpen] = useState(false);
  const createCustomer = useCreateCustomer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof customerSchema>>({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", email: "", phone: "" }
  });

  const onSubmit = (data: z.infer<typeof customerSchema>) => {
    createCustomer.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCustomersQueryKey() });
        setOpen(false);
        form.reset();
        toast({ title: "Customer created" });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err?.data?.error || "Failed to create", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-2" /> Add Customer</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Customer</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl><Input type="email" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="phone" render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={createCustomer.isPending}>
                {createCustomer.isPending ? "Creating..." : "Create Customer"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function CustomerDetailsDialog({ id, onClose }: { id: number, onClose: () => void }) {
  const { data: customer, isLoading } = useGetCustomer(id, { query: { enabled: !!id, queryKey: getGetCustomerQueryKey(id) } });

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Customer Details</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="py-8 text-center text-muted-foreground">Loading details...</div>
        ) : customer ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-2 py-2 border-b">
              <span className="text-muted-foreground font-medium">ID</span>
              <span className="col-span-2 font-mono">{customer.id}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-2 border-b">
              <span className="text-muted-foreground font-medium">Name</span>
              <span className="col-span-2 font-medium">{customer.name}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-2 border-b">
              <span className="text-muted-foreground font-medium">Email</span>
              <span className="col-span-2 font-mono">{customer.email}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-2 border-b">
              <span className="text-muted-foreground font-medium">Phone</span>
              <span className="col-span-2 font-mono">{customer.phone}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 py-2">
              <span className="text-muted-foreground font-medium">Registered</span>
              <span className="col-span-2">{new Date(customer.created_at).toLocaleString()}</span>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-destructive">Failed to load customer.</div>
        )}
      </DialogContent>
    </Dialog>
  );
}
