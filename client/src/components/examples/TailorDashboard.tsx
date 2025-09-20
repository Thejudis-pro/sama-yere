import TailorDashboard from '../TailorDashboard'

export default function TailorDashboardExample() {
  const handleNewOrder = () => {
    console.log('Creating new order');
  };

  const handleViewCalendar = () => {
    console.log('Opening calendar view');
  };

  const handleViewOrder = (orderId: string) => {
    console.log('Viewing order:', orderId);
  };

  return (
    <div className="min-h-screen bg-background">
      <TailorDashboard
        onNewOrder={handleNewOrder}
        onViewCalendar={handleViewCalendar}
        onViewOrder={handleViewOrder}
      />
    </div>
  )
}