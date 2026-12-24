import { pageMetadata } from '../../components/ContentPage';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import ProfileView from '../../components/ProfileView';
import '../account.css';

const PATH = '/profile';
export const metadata = {
  ...pageMetadata(PATH, 'Your account', 'See your Seam & Crest orders, delivery details and account settings.'),
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <>
      <Nav />
      <main id="top" className="wrap acct">
        <ProfileView />
      </main>
      <Footer />
    </>
  );
}
