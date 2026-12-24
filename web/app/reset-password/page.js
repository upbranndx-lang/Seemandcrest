import { pageMetadata } from '../../components/ContentPage';
import AuthShell from '../../components/AuthShell';
import ResetPasswordForm from '../../components/ResetPasswordForm';

const PATH = '/reset-password';
export const metadata = {
  ...pageMetadata(PATH, 'Reset password', 'Choose a new Seam & Crest account password after confirming the email link.'),
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      lead="Use one that you do not use on any other site."
      photo="/images/creation-street.jpg"
      caption="Made for you, one jacket at a time."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
