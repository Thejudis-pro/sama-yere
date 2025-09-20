import OrderCard, { Order } from '../OrderCard'

export default function OrderCardExample() {
  // todo: remove mock functionality
  const mockOrders: Order[] = [
    {
      id: "order-001",
      customerName: "Fatou Diallo",
      customerPhone: "+221 77 123 4567",
      outfitType: "Boubou traditionnel",
      status: "urgent",
      deliveryDate: new Date(Date.now() - 86400000).toISOString(), // Yesterday (overdue)
      fabric: "Bazin riche bleu",
      measurements: { chest: 95, waist: 80, hips: 100, length: 140 }
    },
    {
      id: "order-002", 
      customerName: "Amadou Ndiaye",
      customerPhone: "+221 78 987 6543",
      outfitType: "Costume 3 pièces",
      status: "inProgress",
      deliveryDate: new Date(Date.now() + 3 * 86400000).toISOString(), // 3 days from now
      fabric: "Laine grise",
      measurements: { chest: 102, waist: 85, hips: 95, length: 175 }
    },
    {
      id: "order-003",
      customerName: "Aïssatou Ba",
      customerPhone: "+221 76 555 1234",
      outfitType: "Robe de soirée",
      status: "completed",
      deliveryDate: new Date(Date.now() - 2 * 86400000).toISOString(), // 2 days ago
      fabric: "Soie rose",
      measurements: { chest: 88, waist: 70, hips: 95, length: 120 }
    },
    {
      id: "order-004",
      customerName: "Cheikh Sy",
      outfitType: "Kaftan brodé",
      status: "pending", 
      deliveryDate: new Date(Date.now() + 7 * 86400000).toISOString(), // 1 week from now
      fabric: "Coton blanc"
    }
  ];

  const handleViewDetails = (orderId: string) => {
    console.log('Viewing order details:', orderId);
  };

  const handleCallCustomer = (phone: string) => {
    console.log('Calling customer:', phone);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Order Cards - Regular Size</h3>
        <div className="grid gap-4">
          {mockOrders.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              onViewDetails={handleViewDetails}
              onCallCustomer={handleCallCustomer}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4">Order Cards - Compact Size</h3>
        <div className="grid gap-2">
          {mockOrders.slice(0, 2).map(order => (
            <OrderCard
              key={`compact-${order.id}`}
              order={order}
              onViewDetails={handleViewDetails}
              onCallCustomer={handleCallCustomer}
              compact={true}
            />
          ))}
        </div>
      </div>
    </div>
  )
}