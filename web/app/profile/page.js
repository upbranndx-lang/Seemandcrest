import { pageMetadata } from '../../components/ContentPage';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import ProfileView from '../../components/ProfileView';
import styles from './profile.module.css';

const PATH = '/profile';
export const metadata = {
  ...pageMetadata(PATH, 'Your account', 'See your ATELIER 7 orders, delivery details and account settings.'),
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <>
      <Nav />
      <main id="top" className={styles.profile}>
        <div className="wrap">
          <ProfileView />
        </div>
      </main>
      <Footer />
    </>
  );
}
