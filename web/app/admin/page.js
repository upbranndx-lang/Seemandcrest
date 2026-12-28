import AdminPanel from '../../components/AdminPanel';
import './admin.css';

export const metadata = {
  title: 'Admin',
  description: 'Owner view for products, categories, blogs, orders, enquiries, and newsletter signups.',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
