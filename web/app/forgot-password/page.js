import { pageMetadata } from '../../components/ContentPage';
import AuthShell from '../../components/AuthShell';
import ForgotPasswordForm from '../../components/ForgotPasswordForm';

const PATH = '/forgot-password';
export const metadata = {
  ...pageMetadata(PATH, 'Forgot password', 'Reset your Seam & Crest account password with an email confirmation link.'),
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      lead="Enter your account email and we will send you a link to choose a new one."
      photo="/images/creation-street.jpg"
      caption="Made for you, one jacket at a time."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
