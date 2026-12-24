import { pageMetadata } from '../../components/ContentPage';
import AuthShell from '../../components/AuthShell';
import AuthForm from '../../components/AuthForm';

const PATH = '/login';
export const metadata = {
  ...pageMetadata(PATH, 'Sign in', 'Sign in to save your cart and see past Seam & Crest orders. Checkout still works as a guest.'),
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      lead="Sign in to see your orders and pick up your cart."
      photo="/images/creation-street.jpg"
      caption="Made for you, one jacket at a time."
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
