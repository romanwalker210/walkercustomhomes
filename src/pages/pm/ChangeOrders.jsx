import ChangeOrdersTable from '../../components/features/ChangeOrdersTable';

export default function PMChangeOrders() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Change Orders</h1>
        <p className="text-sm text-gray-500 mt-1">View and manage project change orders</p>
      </div>
      <ChangeOrdersTable canDelete={false} canCreate={true} />
    </div>
  );
}
