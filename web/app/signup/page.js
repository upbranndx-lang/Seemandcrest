import { pageMetadata } from '../../components/ContentPage';
import AuthShell from '../../components/AuthShell';
import AuthForm from '../../components/AuthForm';

const PATH = '/signup';
export const metadata = {
  ...pageMetadata(PATH, 'Create an account', 'Create an optional Seam & Crest account to save your cart and see past orders.'),
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      lead="Save your cart, follow your orders and check out faster."
      photo="/images/creation-back.jpg"
      caption="Your words, your colors, your jacket."
    >
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
