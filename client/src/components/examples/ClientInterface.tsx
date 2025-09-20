import ClientInterface from '../ClientInterface'

export default function ClientInterfaceExample() {
  const handleNewOrderVoice = () => {
    console.log('Starting voice order process');
  };

  const handleNewOrderPhoto = () => {
    console.log('Starting photo order process');
  };

  const handleViewOrder = (orderId: string) => {
    console.log('Viewing order:', orderId);
  };

  return (
    <div className="min-h-screen bg-background">
      <ClientInterface
        onNewOrderVoice={handleNewOrderVoice}
        onNewOrderPhoto={handleNewOrderPhoto}
        onViewOrder={handleViewOrder}
      />
    </div>
  )
}